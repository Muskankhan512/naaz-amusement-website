import { createHash } from "crypto";
import { connectToDatabase } from "@/lib/mongodb";
import LoginAttempt from "@/models/LoginAttempt";

const PAIR_LIMIT = 5;
const PAIR_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const PAIR_LOCK_MS = 10 * 60 * 1000; // 10 minutes

const NAME_LIMIT = 20;
const NAME_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const NAME_LOCK_MS = 30 * 60 * 1000; // 30 minutes

export type LoginScope = "scan" | "counter" | "auth";

function hashAttemptKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

function getKeys(scope: LoginScope, identifier: string, ip: string) {
  const cleanId = identifier.trim().toLowerCase();
  const cleanIp = ip.trim() || "unknown";
  return {
    pairHash: hashAttemptKey(`${scope}:pair:${cleanId}:${cleanIp}`),
    nameHash: hashAttemptKey(`${scope}:name:${cleanId}`),
  };
}

/**
 * Check MongoDB-backed lock state across all serverless instances before checking credentials.
 */
export async function checkLoginLock(
  scope: LoginScope,
  identifier: string,
  ip: string
): Promise<{
  allowed: boolean;
  retryAfterSeconds: number;
  lockType?: "pair" | "name";
}> {
  await connectToDatabase();
  const { pairHash, nameHash } = getKeys(scope, identifier, ip);
  const now = new Date();

  const docs = (await LoginAttempt.find({
    keyHash: { $in: [pairHash, nameHash] },
  })
    .select("keyHash lockedUntil")
    .lean()) as { keyHash: string; lockedUntil?: Date | null }[];

  let maxLockMs = 0;
  let lockType: "pair" | "name" | undefined;

  for (const doc of docs) {
    if (doc.lockedUntil) {
      const untilMs = new Date(doc.lockedUntil).getTime();
      if (untilMs > now.getTime() && untilMs > maxLockMs) {
        maxLockMs = untilMs;
        lockType = doc.keyHash === nameHash ? "name" : "pair";
      }
    }
  }

  if (maxLockMs > now.getTime()) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((maxLockMs - now.getTime()) / 1000)),
      lockType,
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

async function incrementBucket(
  keyHash: string,
  limit: number,
  windowMs: number,
  lockMs: number
) {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);
  const windowExpiry = new Date(now.getTime() + windowMs);
  const lockUntil = new Date(now.getTime() + lockMs);

  // Reset expired, unlocked window before incrementing
  await LoginAttempt.deleteOne({
    keyHash,
    windowStart: { $lte: cutoff },
    $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }],
  });

  let updated;
  try {
    updated = await LoginAttempt.findOneAndUpdate(
      { keyHash },
      {
        $inc: { count: 1 },
        $setOnInsert: {
          keyHash,
          windowStart: now,
          lockedUntil: null,
          expiresAt: windowExpiry,
        },
      },
      { upsert: true, new: true }
    );
  } catch (err: unknown) {
    const isDup =
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: number }).code === 11000;
    if (!isDup) throw err;
    updated = await LoginAttempt.findOneAndUpdate(
      { keyHash },
      { $inc: { count: 1 } },
      { new: true }
    );
  }

  if (updated && updated.count >= limit && !updated.lockedUntil) {
    await LoginAttempt.updateOne(
      { keyHash, lockedUntil: null },
      { $set: { lockedUntil: lockUntil, expiresAt: lockUntil } }
    );
  }
}

/**
 * Record a failed PIN/password attempt in MongoDB for both (name+IP) and (name).
 */
export async function recordFailedLoginAttempt(
  scope: LoginScope,
  identifier: string,
  ip: string
): Promise<void> {
  await connectToDatabase();
  const { pairHash, nameHash } = getKeys(scope, identifier, ip);
  await Promise.all([
    incrementBucket(pairHash, PAIR_LIMIT, PAIR_WINDOW_MS, PAIR_LOCK_MS),
    incrementBucket(nameHash, NAME_LIMIT, NAME_WINDOW_MS, NAME_LOCK_MS),
  ]);
}

/**
 * Reset the (name+IP) failure counter after a valid login.
 */
export async function clearLoginAttempts(
  scope: LoginScope,
  identifier: string,
  ip: string
): Promise<void> {
  await connectToDatabase();
  const { pairHash } = getKeys(scope, identifier, ip);
  await LoginAttempt.deleteOne({ keyHash: pairHash });
}

/**
 * Generalized MongoDB-backed fixed-window rate limiter keyed by SHA-256 hash.
 * Never stores raw IPs or emails.
 */
export async function checkMongoRateLimit(
  rawKey: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  await connectToDatabase();
  const keyHash = hashAttemptKey(rawKey);
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);
  const windowExpiry = new Date(now.getTime() + windowMs);

  await LoginAttempt.deleteOne({
    keyHash,
    windowStart: { $lte: cutoff },
  });

  let updated;
  try {
    updated = await LoginAttempt.findOneAndUpdate(
      { keyHash },
      {
        $inc: { count: 1 },
        $setOnInsert: {
          keyHash,
          windowStart: now,
          lockedUntil: null,
          expiresAt: windowExpiry,
        },
      },
      { upsert: true, new: true }
    );
  } catch (err: unknown) {
    const isDup =
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: number }).code === 11000;
    if (!isDup) throw err;
    updated = await LoginAttempt.findOneAndUpdate(
      { keyHash },
      { $inc: { count: 1 } },
      { new: true }
    );
  }

  const count = Number(updated?.count || 0);
  if (count > limit) {
    const startMs = updated?.windowStart
      ? new Date(updated.windowStart).getTime()
      : now.getTime();
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((startMs + windowMs - now.getTime()) / 1000)
    );
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: 0,
  };
}
