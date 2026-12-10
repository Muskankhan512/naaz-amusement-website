import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getRequestOperator } from "@/lib/scan-auth";
import { resolveRideName } from "@/lib/pass";
import Booking from "@/models/Booking";
import ScanLog from "@/models/ScanLog";

type FailReason = "wrong_ride" | "no_tickets_left" | "invalid" | "expired";

type PassItem = {
  rideSlug: string;
  total: number;
  used: number;
};

async function recordScanLog(entry: {
  operatorId: string;
  operatorName: string;
  rideSlug: string;
  passId: unknown;
  result: "success" | "fail";
  reason: FailReason | null;
}) {
  await ScanLog.create({
    operatorId: entry.operatorId,
    operatorName: entry.operatorName,
    rideSlug: entry.rideSlug,
    passId: entry.passId ?? null,
    result: entry.result,
    reason: entry.reason,
  });
}

export async function POST(request: NextRequest) {
  try {
    const operator = await getRequestOperator(request);
    if (!operator) {
      return NextResponse.json(
        { ok: false, reason: "invalid" as FailReason },
        { status: 401, headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const body = await request.json().catch(() => null);
    const token = typeof body?.token === "string" ? body.token.trim() : "";

    await connectToDatabase();

    if (!token) {
      await recordScanLog({
        operatorId: operator.id,
        operatorName: operator.name,
        rideSlug: operator.rideSlug,
        passId: null,
        result: "fail",
        reason: "invalid",
      });
      return NextResponse.json(
        { ok: false, reason: "invalid" as FailReason },
        { status: 400, headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const now = new Date();
    const rideSlug = operator.rideSlug;

    // Single atomic check-and-increment:
    // Ensures two scanners hitting the last ticket simultaneously cannot both succeed.
    const redeemed = (await Booking.findOneAndUpdate(
      {
        passToken: token,
        status: "Confirmed",
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
        $expr: {
          $gt: [
            {
              $size: {
                $filter: {
                  input: { $ifNull: ["$items", []] },
                  as: "it",
                  cond: {
                    $and: [
                      { $eq: ["$$it.rideSlug", rideSlug] },
                      { $lt: ["$$it.used", "$$it.total"] },
                    ],
                  },
                },
              },
            },
            0,
          ],
        },
      },
      {
        $inc: { "items.$[elem].used": 1 },
      },
      {
        new: true,
        arrayFilters: [{ "elem.rideSlug": rideSlug }],
      }
    ).lean()) as { _id: unknown; items?: PassItem[] } | null;

    if (redeemed) {
      const item = redeemed.items?.find((it) => it.rideSlug === rideSlug);
      const remaining = item ? Math.max(0, item.total - item.used) : 0;
      const rideName = await resolveRideName(rideSlug);

      await recordScanLog({
        operatorId: operator.id,
        operatorName: operator.name,
        rideSlug,
        passId: redeemed._id,
        result: "success",
        reason: null,
      });

      return NextResponse.json(
        { ok: true, rideName, remaining },
        { headers: { "Cache-Control": "no-store, private" } }
      );
    }

    // Atomic update returned null — inspect pass state read-only to report exact reason.
    const existing = (await Booking.findOne({ passToken: token })
      .select("_id status expiresAt items")
      .lean()) as {
      _id: unknown;
      status?: string;
      expiresAt?: Date | string | null;
      items?: PassItem[];
    } | null;

    let reason: FailReason = "invalid";
    if (!existing) {
      reason = "invalid";
    } else if (
      existing.status === "Expired" ||
      (existing.expiresAt && new Date(existing.expiresAt) <= now)
    ) {
      reason = "expired";
    } else if (existing.status !== "Confirmed") {
      reason = "invalid";
    } else {
      const item = existing.items?.find((it) => it.rideSlug === rideSlug);
      if (!item) {
        reason = "wrong_ride";
      } else if (item.used >= item.total) {
        reason = "no_tickets_left";
      }
    }

    await recordScanLog({
      operatorId: operator.id,
      operatorName: operator.name,
      rideSlug,
      passId: existing?._id ?? null,
      result: "fail",
      reason,
    });

    return NextResponse.json(
      { ok: false, reason },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[scan/redeem] Error:", error);
    return NextResponse.json(
      { ok: false, reason: "invalid" as FailReason },
      { status: 500, headers: { "Cache-Control": "no-store, private" } }
    );
  }
}
