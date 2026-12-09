import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, isValidAdminToken } from "@/lib/admin-auth";
import {
  decodeAdminEmail,
  decodeUserEmail,
  verifyUserToken,
} from "@/lib/auth-token";
import { isTokenRevoked } from "@/lib/token-revocation";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, private",
};

async function findSessionUser(email: string | null) {
  if (!email) return null;
  try {
    await connectToDatabase();
    const doc = await User.findOne({ email: email.trim().toLowerCase() })
      .select("name email phone createdAt")
      .lean();
    if (!doc || !("_id" in doc)) return null;
    return {
      id: String(doc._id),
      name: String(doc.name ?? ""),
      email: String(doc.email ?? email),
      phone: String(doc.phone ?? ""),
      createdAt: doc.createdAt
        ? new Date(doc.createdAt as string | Date).toISOString()
        : new Date().toISOString(),
    };
  } catch (err) {
    console.error("[session] Failed to load session user profile:", err);
    return null;
  }
}

export async function GET(request: NextRequest) {
  const adminToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const isAdmin = await isValidAdminToken(adminToken);

  if (isAdmin) {
    const email = decodeAdminEmail(adminToken);
    const user = await findSessionUser(email);
    return NextResponse.json(
      {
        authenticated: true,
        isAdmin: true,
        email,
        user,
      },
      { headers: NO_STORE_HEADERS }
    );
  }

  const userToken = request.cookies.get("naaz-user")?.value;
  const isUser =
    (await verifyUserToken(userToken)) && !(await isTokenRevoked(userToken));

  if (isUser) {
    const email = decodeUserEmail(userToken);
    const user = await findSessionUser(email);
    return NextResponse.json(
      {
        authenticated: true,
        isAdmin: false,
        email,
        user,
      },
      { headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      authenticated: false,
      isAdmin: false,
      email: null,
      user: null,
    },
    { headers: NO_STORE_HEADERS }
  );
}
