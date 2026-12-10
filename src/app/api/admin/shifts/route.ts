import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import Sale from "@/models/Sale";
import Shift from "@/models/Shift";

export async function GET(request: NextRequest) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const shifts = await Shift.find().sort({ startedAt: -1 }).limit(50).lean();
    const shiftIds = shifts.map((s) => s._id);

    const salesByShift = await Sale.aggregate([
      {
        $match: {
          shiftId: { $in: shiftIds },
          status: "completed",
        },
      },
      {
        $group: {
          _id: { shiftId: "$shiftId", paymentMode: "$paymentMode" },
          totalPaise: { $sum: "$totalPaise" },
          count: { $sum: 1 },
        },
      },
    ]);

    const saleTotalsMap = new Map<
      string,
      { cashPaise: number; upiPaise: number; salesCount: number }
    >();
    for (const row of salesByShift) {
      const sid = String(row._id.shiftId);
      const entry = saleTotalsMap.get(sid) || {
        cashPaise: 0,
        upiPaise: 0,
        salesCount: 0,
      };
      if (row._id.paymentMode === "cash") {
        entry.cashPaise += Number(row.totalPaise || 0);
      } else if (row._id.paymentMode === "upi") {
        entry.upiPaise += Number(row.totalPaise || 0);
      }
      entry.salesCount += Number(row.count || 0);
      saleTotalsMap.set(sid, entry);
    }

    const formatted = shifts.map((s) => {
      const sid = String(s._id);
      const totals = saleTotalsMap.get(sid) || {
        cashPaise: 0,
        upiPaise: 0,
        salesCount: 0,
      };
      const collections: {
        id: string;
        amountPaise: number;
        note: string;
        collectedAt: Date;
        collectedBy: string;
      }[] = Array.isArray(s.collections)
        ? s.collections.map(
            (c: {
              _id?: unknown;
              amountPaise: number;
              note?: string;
              collectedAt: Date;
              collectedBy?: string;
            }) => ({
              id: String(c._id || ""),
              amountPaise: Number(c.amountPaise || 0),
              note: String(c.note || ""),
              collectedAt: c.collectedAt,
              collectedBy: String(c.collectedBy || "Admin"),
            })
          )
        : [];

      const collectedTotalPaise = collections.reduce(
        (sum: number, c) => sum + c.amountPaise,
        0
      );
      const liveCashExpectedPaise =
        s.status === "closed"
          ? Number(s.expectedCashPaise || 0)
          : totals.cashPaise;
      const netExpectedCashPaise = Math.max(
        0,
        liveCashExpectedPaise - collectedTotalPaise
      );

      return {
        id: sid,
        counterStaffId: String(s.counterStaffId),
        counterStaffName: String(s.counterStaffName),
        status: String(s.status),
        startedAt: s.startedAt,
        closedAt: s.closedAt ?? null,
        expectedCashPaise: liveCashExpectedPaise,
        collectedTotalPaise,
        netExpectedCashPaise,
        countedCashPaise:
          typeof s.countedCashPaise === "number" ? s.countedCashPaise : null,
        cashDifferencePaise:
          typeof s.cashDifferencePaise === "number"
            ? s.cashDifferencePaise
            : null,
        upiPaise: totals.upiPaise,
        salesCount: totals.salesCount,
        collections,
      };
    });

    return NextResponse.json(
      { shifts: formatted },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[admin/shifts GET] Error:", error);
    return NextResponse.json(
      { message: "Failed to load shifts" },
      { status: 500 }
    );
  }
}
