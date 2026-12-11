import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { checkRateLimit, clearRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  createOperatorToken,
  SCAN_COOKIE_NAME,
  validateOperatorPin,
} from "@/lib/scan-auth";
import { resolveRideName } from "@/lib/pass";
import Operator from "@/models/Operator";

const PIN_LOCK_WINDOW_MS = 10 * 60 * 1000; // 10 minutes lock after 5 wrong PIN attempts

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const ipGate = checkRateLimit(`scan-login:ip:${ip}`, 25, PIN_LOCK_WINDOW_MS);
    if (!ipGate.allowed) {
      return NextResponse.json(
        {
          message:
            "Bahut zyada koshish ho gayi. 10 minute baad phir try karein.",
        },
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

    const attemptKey = `scan-login:fail:${ip}:${nameLower}`;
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
    const operator = await Operator.findOne({ nameLower });

    if (!operator) {
      return NextResponse.json(
        { message: "Operator nahi mila ya PIN galat hai." },
        { status: 401 }
      );
    }

    if (!operator.isActive) {
      return NextResponse.json(
        { message: "Yeh operator account band hai. Admin se baat karein." },
        { status: 403 }
      );
    }

    const pinValid = await bcrypt.compare(pin, operator.pinHash);
    if (!pinValid) {
      return NextResponse.json(
        { message: "Galat PIN. Sahi PIN dalein." },
        { status: 401 }
      );
    }

    clearRateLimit(attemptKey);

    // Record weak/legacy PIN status without blocking existing operators
    const pinWeak = validateOperatorPin(pin) !== null;
    if (operator.isWeakPin !== pinWeak) {
      operator.isWeakPin = pinWeak;
      await operator.save();
    }

    const token = await createOperatorToken(
      operator._id.toString(),
      operator.rideSlug
    );
    const rideName = await resolveRideName(operator.rideSlug);

    const response = NextResponse.json(
      {
        ok: true,
        operator: {
          id: operator._id.toString(),
          name: operator.name,
          rideSlug: operator.rideSlug,
          rideName,
        },
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );

    response.cookies.set(SCAN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 14, // 14 hours
    });

    return response;
  } catch (error) {
    console.error("[scan/login] Error:", error);
    return NextResponse.json(
      { message: "Login mein dikkat aayi. Dobara koshish karein." },
      { status: 500 }
    );
  }
}
