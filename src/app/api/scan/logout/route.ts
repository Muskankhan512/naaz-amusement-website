import { NextRequest, NextResponse } from "next/server";
import { SCAN_COOKIE_NAME } from "@/lib/scan-auth";
import { revokeToken } from "@/lib/token-revocation";

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SCAN_COOKIE_NAME)?.value;
  await revokeToken(token);

  const response = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store, private" } }
  );

  response.cookies.set(SCAN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
