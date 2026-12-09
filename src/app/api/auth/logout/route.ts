import { NextRequest, NextResponse } from "next/server";
import { revokeToken } from "@/lib/token-revocation";

export async function POST(request: NextRequest) {
  const adminToken = request.cookies.get("naaz-admin")?.value;
  const userToken = request.cookies.get("naaz-user")?.value;

  await Promise.all([revokeToken(adminToken), revokeToken(userToken)]);

  const response = NextResponse.json({ ok: true });
  const clearOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };

  response.cookies.set("naaz-admin", "", clearOptions);
  response.cookies.set("naaz-user", "", clearOptions);
  return response;
}
