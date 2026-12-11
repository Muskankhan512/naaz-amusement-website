import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { getClientIp } from "@/lib/rate-limit";
import { validateLoginEnvironment } from "@/lib/env-guard";
import {
  checkLoginLock,
  clearLoginAttempts,
  recordFailedLoginAttempt,
} from "@/lib/login-rate-limit";
import {
  COUNTER_COOKIE_NAME,
  createCounterToken,
} from "@/lib/counter-auth";
import CounterStaff from "@/models/CounterStaff";

export async function POST(request: NextRequest) {
  try {
    const envCheck = validateLoginEnvironment({ secrets: ["COUNTER_SECRET"] });
    if (!envCheck.ok) {
      return NextResponse.json(
        { message: "Counter service configuration error." },
        { status: 500 }
      );
    }

    const ip = getClientIp(request);

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const nameLower = name.toLowerCase();
    const pin = typeof body?.pin === "string" ? body.pin.trim() : "";

    if (!nameLower || !pin) {
      return NextResponse.json(
        { message: "Naam aur PIN dono zaroori hain." },
        { status: 400 }
      );
    }

    const lockGate = await checkLoginLock("counter", nameLower, ip);
    if (!lockGate.allowed) {
      const msg =
        lockGate.lockType === "name"
          ? "Bahut zyada galat PIN try kiye gaye. 30 minute baad try karein."
          : "5 baar galat PIN dala gaya. 10 minute ke liye lock ho gaya hai.";
      return NextResponse.json(
        { message: msg },
        {
          status: 429,
          headers: { "Retry-After": String(lockGate.retryAfterSeconds) },
        }
      );
    }

    await connectToDatabase();
    const staff = await CounterStaff.findOne({ nameLower });

    if (!staff) {
      await recordFailedLoginAttempt("counter", nameLower, ip);
      return NextResponse.json(
        { message: "Counter staff nahi mila ya PIN galat hai." },
        { status: 401 }
      );
    }

    if (!staff.isActive) {
      return NextResponse.json(
        { message: "Yeh counter account band hai. Admin se baat karein." },
        { status: 403 }
      );
    }

    const pinValid = await bcrypt.compare(pin, staff.pinHash);
    if (!pinValid) {
      await recordFailedLoginAttempt("counter", nameLower, ip);
      return NextResponse.json(
        { message: "Galat PIN. Sahi PIN dalein." },
        { status: 401 }
      );
    }

    await clearLoginAttempts("counter", nameLower, ip);

    const token = await createCounterToken(staff._id.toString());
    const response = NextResponse.json(
      {
        ok: true,
        staff: {
          id: staff._id.toString(),
          name: staff.name,
        },
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );

    response.cookies.set(COUNTER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 14,
    });

    return response;
  } catch (error) {
    console.error("[counter/login] Error:", error);
    return NextResponse.json(
      { message: "Login mein dikkat aayi. Dobara try karein." },
      { status: 500 }
    );
  }
}
