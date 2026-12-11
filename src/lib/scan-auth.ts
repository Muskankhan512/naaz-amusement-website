import { NextRequest } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { isTokenRevoked } from "@/lib/token-revocation";
import Operator from "@/models/Operator";

export const SCAN_COOKIE_NAME = "naaz-scan";
const DEFAULT_SHIFT_TTL_MS = 1000 * 60 * 60 * 14; // 14 hours

export const COMMON_WEAK_OPERATOR_PINS = [
  "0000",
  "1111",
  "1234",
  "4321",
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
  "234567",
  "345678",
  "456789",
  "987654",
  "876543",
  "765432",
  "121212",
  "112233",
  "123123",
];

const TRIVIAL_OPERATOR_PIN_SET = new Set(COMMON_WEAK_OPERATOR_PINS);

/**
 * Enforce 6-digit non-trivial operator PIN in EVERY environment.
 * Returns null if strong, or an error message if invalid/weak.
 */
export function validateOperatorPin(pin: string): string | null {
  if (!/^\d{6}$/.test(pin)) {
    return "PIN poore 6 digits ka hona chahiye.";
  }
  const isSequentialAsc = "0123456789012345".includes(pin);
  const isSequentialDesc = "9876543210987654".includes(pin);
  const isRepeatedDigit = /^(\d)\1{5}$/.test(pin);
  const isRepeatingPattern = /^(\d{2})\1{2}$/.test(pin) || /^(\d{3})\1$/.test(pin);

  if (
    TRIVIAL_OPERATOR_PIN_SET.has(pin) ||
    isSequentialAsc ||
    isSequentialDesc ||
    isRepeatedDigit ||
    isRepeatingPattern
  ) {
    return "Yeh PIN bahut aasan hai (jaise 123456 ya 111111). Majboot 6-digit PIN rakhein.";
  }
  return null;
}

const encoder = new TextEncoder();

function getScanSecret(): string {
  const secret = process.env.SCAN_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error("SCAN_SECRET environment variable is required.");
  }
  return secret;
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacScan(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(getScanSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return toHex(signature);
}

export type OperatorTokenClaims = {
  operatorId: string;
  rideSlug: string;
  exp: number;
  jti: string;
};

/**
 * Create a signed `<base64(operatorId|rideSlug|exp|jti)>.<hmac>` operator session token.
 * Locked strictly to a single rideSlug.
 */
export async function createOperatorToken(
  operatorId: string,
  rideSlug: string,
  ttlMs: number = DEFAULT_SHIFT_TTL_MS
): Promise<string> {
  const cleanRideSlug = rideSlug.trim().toLowerCase();
  const jti = crypto.randomUUID();
  const exp = Date.now() + ttlMs;
  const payload = `${operatorId}|${cleanRideSlug}|${exp}|${jti}`;
  const signature = await hmacScan(payload);
  return `${btoa(payload)}.${signature}`;
}

export async function verifyOperatorToken(
  token?: string | null
): Promise<OperatorTokenClaims | null> {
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
    expected = await hmacScan(payload);
  } catch {
    return null;
  }

  if (expected !== signature) return null;

  const [operatorId, rideSlug, expStr, jti] = payload.split("|");
  const exp = Number(expStr);
  if (!operatorId || !rideSlug || !jti || !Number.isFinite(exp) || Date.now() > exp) {
    return null;
  }

  return { operatorId, rideSlug, exp, jti };
}

export type VerifiedOperator = {
  id: string;
  name: string;
  rideSlug: string;
};

/**
 * Verify operator cookie signature, revocation status, and active DB record.
 */
export async function getRequestOperator(
  request: NextRequest
): Promise<VerifiedOperator | null> {
  const token = request.cookies.get(SCAN_COOKIE_NAME)?.value;
  const claims = await verifyOperatorToken(token);
  if (!claims) return null;

  if (await isTokenRevoked(token)) return null;

  await connectToDatabase();
  const operator = (await Operator.findById(claims.operatorId)
    .select("name rideSlug isActive")
    .lean()) as {
    _id: { toString: () => string };
    name: string;
    rideSlug: string;
    isActive: boolean;
  } | null;

  if (!operator || !operator.isActive) return null;
  if (operator.rideSlug.toLowerCase() !== claims.rideSlug.toLowerCase()) {
    return null;
  }

  return {
    id: operator._id.toString(),
    name: operator.name,
    rideSlug: operator.rideSlug.toLowerCase(),
  };
}
