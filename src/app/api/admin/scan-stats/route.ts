import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import { rides as defaultRides } from "@/lib/rides";
import Ride from "@/models/Ride";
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

    const [rows, dbRides] = await Promise.all([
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
      Ride.find().select("slug name").lean(),
    ]);

    const rideNameMap = new Map<string, string>(
      defaultRides.map((r) => [r.slug, r.name])
    );
    for (const r of dbRides) {
      rideNameMap.set(String(r.slug), String(r.name));
    }

    const byRideMap = new Map<
      string,
      {
        rideSlug: string;
        rideName: string;
        totalScanned: number;
        totalFailed: number;
        operators: {
          operatorId: string;
          operatorName: string;
          scanned: number;
          failed: number;
        }[];
      }
    >();

    let totalScannedToday = 0;

    for (const row of rows) {
      const rideSlug = String(row._id.rideSlug);
      const scanned = Number(row.scanned || 0);
      const failed = Number(row.failed || 0);
      totalScannedToday += scanned;

      let group = byRideMap.get(rideSlug);
      if (!group) {
        group = {
          rideSlug,
          rideName: rideNameMap.get(rideSlug) || rideSlug,
          totalScanned: 0,
          totalFailed: 0,
          operators: [],
        };
        byRideMap.set(rideSlug, group);
      }

      group.totalScanned += scanned;
      group.totalFailed += failed;
      group.operators.push({
        operatorId: String(row._id.operatorId),
        operatorName: String(row._id.operatorName || "Unknown"),
        scanned,
        failed,
      });
    }

    return NextResponse.json(
      {
        dateIst: dateLabel,
        totalScannedToday,
        byRide: Array.from(byRideMap.values()).sort(
          (a, b) => b.totalScanned - a.totalScanned
        ),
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
