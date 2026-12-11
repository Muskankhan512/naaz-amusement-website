import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { isAdminEmail } from "@/lib/admin";
import { createAdminToken, createUserToken } from "@/lib/auth-token";
import { getClientIp } from "@/lib/rate-limit";
import { validateLoginEnvironment } from "@/lib/env-guard";
import {
  checkLoginLock,
  clearLoginAttempts,
  recordFailedLoginAttempt,
} from "@/lib/login-rate-limit";
import User from "@/models/User";
import bcrypt from "bcryptjs";

const ADMIN_COOKIE = "naaz-admin";

type LoginUser = {
  _id: { toString: () => string };
  name: string;
  email: string;
  phone: string;
  password: string;
  createdAt: Date;
  save: () => Promise<unknown>;
};

function userResponse(user: LoginUser) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    createdAt: user.createdAt,
  };
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Internal Server Error";
}

export async function POST(request: NextRequest) {
  try {
    const envCheck = validateLoginEnvironment({
      secrets: ["ADMIN_SECRET", "USER_SECRET"],
      requireAdminEmail: true,
    });
    if (!envCheck.ok) {
      return NextResponse.json(
        { message: "Authentication service configuration error." },
        { status: 500 }
      );
    }

    const clientIp = getClientIp(request);

    const { email, password } = await request.json();
    const lowerEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const suppliedPassword = typeof password === "string" ? password : "";
    const isAdmin = isAdminEmail(lowerEmail);

    if (!lowerEmail) {
      return NextResponse.json(
        { message: "Email is required" },
        { status: 400 }
      );
    }

    if (!suppliedPassword) {
      return NextResponse.json(
        { message: "Password is required" },
        { status: 400 }
      );
    }

    const lockGate = await checkLoginLock("auth", lowerEmail, clientIp);
    if (!lockGate.allowed) {
      const msg =
        lockGate.lockType === "name"
          ? "Too many failed login attempts for this account. Please wait 30 minutes and try again."
          : "Too many failed login attempts for this account. Please wait 10 minutes and try again.";
      return NextResponse.json(
        { message: msg },
        {
          status: 429,
          headers: { "Retry-After": String(lockGate.retryAfterSeconds) },
        }
      );
    }

    let userDetails = null;

    await connectToDatabase();
    const user = await User.findOne({ email: lowerEmail });

    if (!user) {
      await recordFailedLoginAttempt("auth", lowerEmail, clientIp);
      return NextResponse.json(
        { message: isAdmin ? "Admin account not found" : "User not found" },
        { status: 404 }
      );
    }

    const storedPasswordMatches = await bcrypt.compare(
      suppliedPassword,
      user.password
    );

    if (!storedPasswordMatches) {
      await recordFailedLoginAttempt("auth", lowerEmail, clientIp);
      return NextResponse.json(
        { message: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Clear failed-attempt counter for name+IP on valid credentials
    await clearLoginAttempts("auth", lowerEmail, clientIp);
    userDetails = user;

    const response = NextResponse.json(
      {
        ...userResponse(userDetails as LoginUser),
        isAdmin,
      },
      {
        headers: {
          "Cache-Control": "no-store, private",
        },
      }
    );

    const cookieBase = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
    };

    if (isAdmin) {
      response.cookies.set(ADMIN_COOKIE, await createAdminToken(lowerEmail), {
        ...cookieBase,
        maxAge: 60 * 60 * 24 * 7,
      });
      response.cookies.set("naaz-user", "", { ...cookieBase, maxAge: 0 });
    } else {
      response.cookies.set("naaz-user", await createUserToken(lowerEmail), {
        ...cookieBase,
        maxAge: 60 * 60 * 24 * 7,
      });
      response.cookies.set(ADMIN_COOKIE, "", { ...cookieBase, maxAge: 0 });
    }

    return response;
  } catch (error: unknown) {
    console.error("Login error:", error);
    return NextResponse.json(
      { message: getErrorMessage(error) },
      { status: 500 }
    );
  }
}
