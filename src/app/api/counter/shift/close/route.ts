import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getRequestCounterStaff } from "@/lib/counter-auth";
import Sale from "@/models/Sale";
import Shift from "@/models/Shift";

export async function POST(request: NextRequest) {
  try {
    const staff = await getRequestCounterStaff(request);
    if (!staff) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    let countedCashPaise: number | null = null;

    if (typeof body?.countedCashPaise === "number") {
      countedCashPaise = Math.round(body.countedCashPaise);
    } else if (
      typeof body?.countedCashRupees === "number" ||
      (typeof body?.countedCashRupees === "string" &&
        body.countedCashRupees.trim() !== "")
    ) {
      const rupees = Number(body.countedCashRupees);
      if (Number.isFinite(rupees)) {
        countedCashPaise = Math.round(rupees * 100);
      }
    }

    if (
      countedCashPaise === null ||
      !Number.isFinite(countedCashPaise) ||
      countedCashPaise < 0
    ) {
      return NextResponse.json(
        { message: "Sahi gina hua cash amount dalein." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const shift = await Shift.findOne({
      counterStaffId: staff.id,
      status: "open",
    }).sort({ startedAt: -1 });

    if (!shift) {
      return NextResponse.json(
        { message: "Koi open shift nahi mili." },
        { status: 400 }
      );
    }

    // Sum all completed cash sales for this shift
    const cashAgg = await Sale.aggregate([
      {
        $match: {
          shiftId: shift._id,
          paymentMode: "cash",
          status: "completed",
        },
      },
      {
        $group: {
          _id: null,
          totalPaise: { $sum: "$totalPaise" },
        },
      },
    ]);

    const expectedCashPaise = Number(cashAgg[0]?.totalPaise || 0);
    const collectedCashPaise = (shift.collections || []).reduce(
      (sum: number, c: { amountPaise?: number }) => sum + Number(c.amountPaise || 0),
      0
    );
    const netExpectedCashPaise = Math.max(0, expectedCashPaise - collectedCashPaise);
    const cashDifferencePaise = countedCashPaise - netExpectedCashPaise;

    shift.status = "closed";
    shift.closedAt = new Date();
    shift.expectedCashPaise = expectedCashPaise;
    shift.countedCashPaise = countedCashPaise;
    shift.cashDifferencePaise = cashDifferencePaise;
    await shift.save();

    return NextResponse.json(
      {
        ok: true,
        shift: {
          id: shift._id.toString(),
          status: shift.status,
          startedAt: shift.startedAt,
          closedAt: shift.closedAt,
          expectedCashPaise,
          collectedCashPaise,
          netExpectedCashPaise,
          countedCashPaise,
          cashDifferencePaise,
          hasMismatch: cashDifferencePaise !== 0,
        },
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[counter/shift/close] Error:", error);
    return NextResponse.json(
      { message: "Shift band karne mein dikkat aayi." },
      { status: 500 }
    );
  }
}
