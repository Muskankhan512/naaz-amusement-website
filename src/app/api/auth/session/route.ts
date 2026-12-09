import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, isValidAdminToken } from "@/lib/admin-auth";
import {
  decodeAdminEmail,
  decodeUserEmail,
  verifyUserToken,
} from "@/lib/auth-token";

export async function GET(request: NextRequest) {
  const adminToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const isAdmin = await isValidAdminToken(adminToken);

  if (isAdmin) {
    return NextResponse.json({
      authenticated: true,
      isAdmin: true,
      email: decodeAdminEmail(adminToken),
    });
  }

  const userToken = request.cookies.get("naaz-user")?.value;
  const isUser = await verifyUserToken(userToken);

  if (isUser) {
    return NextResponse.json({
      authenticated: true,
      isAdmin: false,
      email: decodeUserEmail(userToken),
    });
  }

  return NextResponse.json({
    authenticated: false,
    isAdmin: false,
    email: null,
  });
}
