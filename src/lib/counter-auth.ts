import { NextRequest } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { isTokenRevoked } from "@/lib/token-revocation";
import CounterStaff from "@/models/CounterStaff";

export const COUNTER_COOKIE_NAME = "naaz-counter";
const DEFAULT_SHIFT_TTL_MS = 1000 * 60 * 60 * 14; // 14 hours

const encoder = new TextEncoder();

function getCounterSecret(): string {
  const secret = process.env.COUNTER_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error("COUNTER_SECRET environment variable is required.");
  }
  return secret;
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacCounter(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getCounterSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return toHex(signature);
}

const TRIVIAL_PINS = new Set([
  "000000",
  "111111",
  "222222",
  "333333",
  "444444",
  "555555",
  "666666",
  "777777",
  "888888",
  "999999",
  "123456",
  "654321",
  "012345",
  "543210",
  "121212",
  "112233",
]);

export function validateCounterPin(pin: string): string | null {
  if (!/^\d{6}$/.test(pin)) {
    return "PIN must be exactly 6 digits.";
  }
  if (process.env.NODE_ENV === "production") {
    if (TRIVIAL_PINS.has(pin) || /^(\d)\1{5}$/.test(pin)) {
      return "Please choose a stronger 6-digit PIN (avoid 123456 or repeated digits).";
    }
  }
  return null;
}

export type CounterTokenClaims = {
  staffId: string;
  exp: number;
  jti: string;
};

/**
 * Create a signed `<base64(staffId|exp|jti)>.<hmac>` counter staff session token.
 */
export async function createCounterToken(
  staffId: string,
  ttlMs: number = DEFAULT_SHIFT_TTL_MS
): Promise<string> {
  const jti = crypto.randomUUID();
  const exp = Date.now() + ttlMs;
  const payload = `${staffId}|${exp}|${jti}`;
  const signature = await hmacCounter(payload);
  return `${btoa(payload)}.${signature}`;
}

export async function verifyCounterToken(
  token?: string | null
): Promise<CounterTokenClaims | null> {
  if (!token) return null;

  const [payloadB64, signature] = token.split(".");
  if (!payloadB64 || !signature) return null;

  let payload: string;
  try {
    payload = atob(payloadB64);
  } catch {
    return null;
  }

  let expected: string;
  try {
    expected = await hmacCounter(payload);
  } catch {
    return null;
  }

  if (expected !== signature) return null;

  const [staffId, expStr, jti] = payload.split("|");
  const exp = Number(expStr);
  if (!staffId || !jti || !Number.isFinite(exp) || Date.now() > exp) {
    return null;
  }

  return { staffId, exp, jti };
}

export type VerifiedCounterStaff = {
  id: string;
  name: string;
};

/**
 * Verify counter staff cookie signature, revocation status, and active DB record.
 */
export async function getRequestCounterStaff(
  request: NextRequest
): Promise<VerifiedCounterStaff | null> {
  const token = request.cookies.get(COUNTER_COOKIE_NAME)?.value;
  const claims = await verifyCounterToken(token);
  if (!claims) return null;

  if (await isTokenRevoked(token)) return null;

  await connectToDatabase();
  const staff = (await CounterStaff.findById(claims.staffId)
    .select("name isActive")
    .lean()) as {
    _id: { toString: () => string };
    name: string;
    isActive: boolean;
  } | null;

  if (!staff || !staff.isActive) return null;

  return {
    id: staff._id.toString(),
    name: staff.name,
  };
}
