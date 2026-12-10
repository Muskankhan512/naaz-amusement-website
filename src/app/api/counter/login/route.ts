import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { checkRateLimit, clearRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  COUNTER_COOKIE_NAME,
  createCounterToken,
} from "@/lib/counter-auth";
import CounterStaff from "@/models/CounterStaff";

const PIN_LOCK_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const ipGate = checkRateLimit(
      `counter-login:ip:${ip}`,
      25,
      PIN_LOCK_WINDOW_MS
    );
    if (!ipGate.allowed) {
      return NextResponse.json(
        { message: "Bahut zyada koshish ho gayi. 10 minute baad try karein." },
        {
          status: 429,
          headers: { "Retry-After": String(ipGate.retryAfterSeconds) },
        }
      );
    }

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

    const attemptKey = `counter-login:fail:${ip}:${nameLower}`;
    const failGate = checkRateLimit(attemptKey, 5, PIN_LOCK_WINDOW_MS);
    if (!failGate.allowed) {
      return NextResponse.json(
        {
          message:
            "5 baar galat PIN dala gaya. 10 minute ke liye lock ho gaya hai.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(failGate.retryAfterSeconds) },
        }
      );
    }

    await connectToDatabase();
    const staff = await CounterStaff.findOne({ nameLower });

    if (!staff) {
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
      return NextResponse.json(
        { message: "Galat PIN. Sahi PIN dalein." },
        { status: 401 }
      );
    }

    clearRateLimit(attemptKey);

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
