import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { isAdminEmail } from "@/lib/admin";
import { createAdminToken, createUserToken } from "@/lib/auth-token";
import {
  checkRateLimit,
  clearRateLimit,
  getClientIp,
} from "@/lib/rate-limit";
import User from "@/models/User";
import bcrypt from "bcryptjs";

const ADMIN_COOKIE = "naaz-admin";
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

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
    const clientIp = getClientIp(request);
    const ipGate = checkRateLimit(`login:ip:${clientIp}`, 20, LOGIN_WINDOW_MS);
    if (!ipGate.allowed) {
      return NextResponse.json(
        { message: "Too many login attempts. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(ipGate.retryAfterSeconds) },
        }
      );
    }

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

    const attemptKey = `login:fail:${clientIp}:${lowerEmail}`;
    const failGate = checkRateLimit(attemptKey, 5, LOGIN_WINDOW_MS);
    if (!failGate.allowed) {
      return NextResponse.json(
        {
          message:
            "Too many failed login attempts for this account. Please wait 15 minutes and try again.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(failGate.retryAfterSeconds) },
        }
      );
    }

    let userDetails = null;

    await connectToDatabase();
    const user = await User.findOne({ email: lowerEmail });

    if (!user) {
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
      return NextResponse.json(
        { message: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Clear failed-attempt counter on valid credentials
    clearRateLimit(attemptKey);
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
