import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getRequestCounterStaff } from "@/lib/counter-auth";
import Shift from "@/models/Shift";

export async function GET(request: NextRequest) {
  const staff = await getRequestCounterStaff(request);
  if (!staff) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  await connectToDatabase();
  const openShift = (await Shift.findOne({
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
      openShift: openShift
        ? {
            id: openShift._id.toString(),
            status: openShift.status,
            startedAt: openShift.startedAt,
          }
        : null,
    },
    { headers: { "Cache-Control": "no-store, private" } }
  );
}
