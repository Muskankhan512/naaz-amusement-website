import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getRequestCounterStaff } from "@/lib/counter-auth";
import { isRazorpayTestMode } from "@/lib/razorpay";
import Shift from "@/models/Shift";

export async function GET(request: NextRequest) {
  try {
    const staff = await getRequestCounterStaff(request);
    if (!staff) {
      return NextResponse.json(
        { authenticated: false, staff: null, openShift: null },
        { status: 401, headers: { "Cache-Control": "no-store, private" } }
      );
    }

    await connectToDatabase();
    const openShiftDoc = (await Shift.findOne({
      counterStaffId: staff.id,
      status: "open",
    })
      .select("_id status startedAt")
      .sort({ startedAt: -1 })
      .lean()) as {
      _id: { toString: () => string };
      status: string;
      startedAt: Date;
    } | null;

    return NextResponse.json(
      {
        authenticated: true,
        staff,
        testMode: isRazorpayTestMode(),
        openShift: openShiftDoc
          ? {
              id: openShiftDoc._id.toString(),
              status: openShiftDoc.status,
              startedAt: openShiftDoc.startedAt,
            }
          : null,
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[counter/session] Error:", error);
    return NextResponse.json(
      { authenticated: false, staff: null, openShift: null },
      { status: 500, headers: { "Cache-Control": "no-store, private" } }
    );
  }
}
