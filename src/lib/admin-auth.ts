import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { decodeAdminEmail, verifyAdminToken } from "@/lib/auth-token";
import { isAdminEmail } from "@/lib/admin";
import { isTokenRevoked } from "@/lib/token-revocation";

export const ADMIN_COOKIE_NAME = "naaz-admin";

/**
 * Verify an admin token cryptographically, ensure it is not revoked, and confirm email matches ADMIN_EMAIL.
 */
export async function isValidAdminToken(token?: string | null): Promise<boolean> {
  if (!token) return false;
  const validSignature = await verifyAdminToken(token);
  if (!validSignature) return false;

  const email = decodeAdminEmail(token);
  if (!isAdminEmail(email)) return false;

  if (await isTokenRevoked(token)) return false;

  return true;
}

/**
 * Verify admin session on an incoming NextRequest (API route handler).
 */
export async function isRequestAdmin(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return isValidAdminToken(token);
}

/**
 * Return verified admin email from an incoming NextRequest, or null if unauthorized.
 */
export async function getRequestAdminEmail(
  request: NextRequest
): Promise<string | null> {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const isAdmin = await isValidAdminToken(token);
  if (!isAdmin) return null;
  return decodeAdminEmail(token);
}

/**
 * Verify admin session from server component / route cookie store.
 */
export async function getServerAdminStatus(): Promise<{
  isAdmin: boolean;
  adminEmail: string | null;
}> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const isAdmin = await isValidAdminToken(token);
  return {
    isAdmin,
    adminEmail: isAdmin ? decodeAdminEmail(token) : null,
  };
}
