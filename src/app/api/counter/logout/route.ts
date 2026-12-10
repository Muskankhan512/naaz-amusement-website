import { NextRequest, NextResponse } from "next/server";
import { COUNTER_COOKIE_NAME } from "@/lib/counter-auth";
import { revokeToken } from "@/lib/token-revocation";

export async function POST(request: NextRequest) {
  const token = request.cookies.get(COUNTER_COOKIE_NAME)?.value;
  await revokeToken(token);

  const response = NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store, private" } }
  );

  response.cookies.set(COUNTER_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
