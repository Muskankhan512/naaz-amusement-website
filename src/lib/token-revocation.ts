import { createHash } from "crypto";
import { connectToDatabase } from "@/lib/mongodb";
import RevokedToken from "@/models/RevokedToken";

const globalForRevocation = globalThis as typeof globalThis & {
  __naazRevokedTokens?: Map<string, number>;
};

const revokedCache =
  globalForRevocation.__naazRevokedTokens ?? new Map<string, number>();

if (!globalForRevocation.__naazRevokedTokens) {
  globalForRevocation.__naazRevokedTokens = revokedCache;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function getTokenExpiryMs(token: string): number {
  const fallback = Date.now() + 1000 * 60 * 60 * 24 * 7;
  const [payloadB64] = token.split(".");
  if (!payloadB64) return fallback;
  try {
    const payload = Buffer.from(payloadB64, "base64").toString("utf8");
    const exp = Number(payload.split("|")[1]);
    return Number.isFinite(exp) && exp > Date.now() ? exp : fallback;
  } catch {
    return fallback;
  }
}

export async function revokeToken(token?: string | null): Promise<void> {
  if (!token) return;
  const tokenHash = hashToken(token);
  const expMs = getTokenExpiryMs(token);

  revokedCache.set(tokenHash, expMs);

  try {
    await connectToDatabase();
    await RevokedToken.updateOne(
      { tokenHash },
      { $setOnInsert: { tokenHash, expiresAt: new Date(expMs) } },
      { upsert: true }
    );
  } catch (err) {
    console.error("[auth] Failed to persist revoked token:", err);
  }
}

export async function isTokenRevoked(token?: string | null): Promise<boolean> {
  if (!token) return false;
  const tokenHash = hashToken(token);
  const cachedExp = revokedCache.get(tokenHash);
  if (cachedExp !== undefined) {
    if (cachedExp > Date.now()) return true;
    revokedCache.delete(tokenHash);
  }

  try {
    await connectToDatabase();
    const doc = await RevokedToken.findOne({ tokenHash }).lean();
    if (doc) {
      revokedCache.set(tokenHash, new Date(doc.expiresAt).getTime());
      return true;
    }
  } catch (err) {
    console.error("[auth] Failed to check revoked token:", err);
  }

  return false;
}
