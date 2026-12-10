import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getRequestCounterStaff } from "@/lib/counter-auth";
import Shift from "@/models/Shift";

export async function POST(request: NextRequest) {
  try {
    const staff = await getRequestCounterStaff(request);
    if (!staff) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const existing = (await Shift.findOne({
      counterStaffId: staff.id,
      status: "open",
    })
      .select("_id status startedAt")
      .lean()) as {
      _id: { toString: () => string };
      status: string;
      startedAt: Date;
    } | null;

    if (existing) {
      return NextResponse.json(
        {
          ok: true,
          shift: {
            id: existing._id.toString(),
            status: existing.status,
            startedAt: existing.startedAt,
          },
        },
        { headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const created = await Shift.create({
      counterStaffId: staff.id,
      counterStaffName: staff.name,
      status: "open",
      startedAt: new Date(),
    });

    return NextResponse.json(
      {
        ok: true,
        shift: {
          id: created._id.toString(),
          status: created.status,
          startedAt: created.startedAt,
        },
      },
      { status: 201, headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[counter/shift/start] Error:", error);
    return NextResponse.json(
      { message: "Shift shuru nahi ho payi." },
      { status: 500 }
    );
  }
}
