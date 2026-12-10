import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import { rides as defaultRides } from "@/lib/rides";
import Booking from "@/models/Booking";
import Ride from "@/models/Ride";
import Sale from "@/models/Sale";
import ScanLog from "@/models/ScanLog";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function getIstDayStartUtc(): { startUtc: Date; dateLabel: string } {
  const istNow = new Date(Date.now() + IST_OFFSET_MS);
  const year = istNow.getUTCFullYear();
  const month = istNow.getUTCMonth();
  const day = istNow.getUTCDate();
  const startUtc = new Date(Date.UTC(year, month, day) - IST_OFFSET_MS);
  const mm = String(month + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return { startUtc, dateLabel: `${year}-${mm}-${dd}` };
}

export async function GET(request: NextRequest) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const { startUtc, dateLabel } = getIstDayStartUtc();

    const [scanRows, counterSaleRows, counterMoneyRows, onlineBookingRows, dbRides] =
      await Promise.all([
        ScanLog.aggregate([
          { $match: { timestamp: { $gte: startUtc } } },
          {
            $group: {
              _id: {
                rideSlug: "$rideSlug",
                operatorId: "$operatorId",
                operatorName: "$operatorName",
              },
              scanned: {
                $sum: { $cond: [{ $eq: ["$result", "success"] }, 1, 0] },
              },
              failed: {
                $sum: { $cond: [{ $eq: ["$result", "fail"] }, 1, 0] },
              },
            },
          },
          { $sort: { "_id.rideSlug": 1, scanned: -1 } },
        ]),
        Sale.aggregate([
          { $match: { createdAt: { $gte: startUtc }, status: "completed" } },
          { $unwind: "$items" },
          {
            $group: {
              _id: {
                rideSlug: "$items.rideSlug",
                source: "$source",
              },
              qty: { $sum: "$items.quantity" },
            },
          },
        ]),
        Sale.aggregate([
          { $match: { createdAt: { $gte: startUtc }, status: "completed" } },
          {
            $group: {
              _id: "$paymentMode",
              totalPaise: { $sum: "$totalPaise" },
              count: { $sum: 1 },
            },
          },
        ]),
        Booking.find({
          source: "online",
          status: { $in: ["Confirmed", "Scanned"] },
          createdAt: { $gte: startUtc },
        })
          .select("tickets items totalPrice")
          .lean(),
        Ride.find().select("slug name").lean(),
      ]);

    const rideNameMap = new Map<string, string>(
      defaultRides.map((r) => [r.slug, r.name])
    );
    for (const r of dbRides) {
      rideNameMap.set(String(r.slug).toLowerCase(), String(r.name));
    }

    type RideAgg = {
      rideSlug: string;
      rideName: string;
      counterSold: number;
      onlineSold: number;
      totalSold: number;
      totalScanned: number;
      totalFailed: number;
      difference: number;
      highMismatch: boolean;
      operators: {
        operatorId: string;
        operatorName: string;
        scanned: number;
        failed: number;
      }[];
    };

    const byRideMap = new Map<string, RideAgg>();
    const ensureRide = (rideSlug: string): RideAgg => {
      const slug = rideSlug.toLowerCase();
      let entry = byRideMap.get(slug);
      if (!entry) {
        entry = {
          rideSlug: slug,
          rideName: rideNameMap.get(slug) || slug,
          counterSold: 0,
          onlineSold: 0,
          totalSold: 0,
          totalScanned: 0,
          totalFailed: 0,
          difference: 0,
          highMismatch: false,
          operators: [],
        };
        byRideMap.set(slug, entry);
      }
      return entry;
    };

    let totalScannedToday = 0;
    for (const row of scanRows) {
      const entry = ensureRide(String(row._id.rideSlug));
      const scanned = Number(row.scanned || 0);
      const failed = Number(row.failed || 0);
      totalScannedToday += scanned;
      entry.totalScanned += scanned;
      entry.totalFailed += failed;
      entry.operators.push({
        operatorId: String(row._id.operatorId),
        operatorName: String(row._id.operatorName || "Unknown"),
        scanned,
        failed,
      });
    }

    let totalSoldToday = 0;
    for (const row of counterSaleRows) {
      const entry = ensureRide(String(row._id.rideSlug));
      const qty = Number(row.qty || 0);
      entry.counterSold += qty;
      totalSoldToday += qty;
    }

    let onlinePaise = 0;
    for (const b of onlineBookingRows) {
      onlinePaise += Math.round(Number(b.totalPrice || 0) * 100);
      const list =
        Array.isArray(b.items) && b.items.length > 0
          ? b.items.map((it: { rideSlug: string; total: number }) => ({
              rideSlug: it.rideSlug,
              qty: Number(it.total || 0),
            }))
          : (b.tickets || []).map((t: { rideSlug: string; quantity: number }) => ({
              rideSlug: t.rideSlug,
              qty: Number(t.quantity || 0),
            }));
      for (const item of list) {
        const entry = ensureRide(String(item.rideSlug));
        entry.onlineSold += item.qty;
        totalSoldToday += item.qty;
      }
    }

    let cashPaise = 0;
    let upiPaise = 0;
    for (const m of counterMoneyRows) {
      if (m._id === "cash") cashPaise = Number(m.totalPaise || 0);
      if (m._id === "upi") upiPaise = Number(m.totalPaise || 0);
    }

    const byRide = Array.from(byRideMap.values())
      .map((r) => {
        const totalSold = r.counterSold + r.onlineSold;
        const difference = totalSold - r.totalScanned;
        const absDiff = Math.abs(difference);
        const highMismatch =
          r.totalScanned > totalSold ||
          absDiff >= 5 ||
          (totalSold >= 4 && absDiff / totalSold >= 0.25);

        return {
          ...r,
          totalSold,
          difference,
          highMismatch,
        };
      })
      .sort((a, b) => b.totalSold + b.totalScanned - (a.totalSold + a.totalScanned));

    return NextResponse.json(
      {
        dateIst: dateLabel,
        totalScannedToday,
        totalSoldToday,
        moneySummary: {
          cashPaise,
          upiPaise,
          onlinePaise,
          totalCollectedPaise: cashPaise + upiPaise + onlinePaise,
        },
        byRide,
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[admin/scan-stats] Error:", error);
    return NextResponse.json(
      { message: "Failed to load scan summary" },
      { status: 500 }
    );
  }
}
