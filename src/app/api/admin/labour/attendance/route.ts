import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import { isValidDateStr } from "@/lib/labour-hisaab";
import LabourWorker from "@/models/LabourWorker";
import LabourAttendance from "@/models/LabourAttendance";

export async function POST(request: NextRequest) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const workerId = typeof body?.workerId === "string" ? body.workerId : "";
    const date = body?.date;
    const location =
      typeof body?.location === "string" ? body.location.trim() : "";
    const status = body?.status;
    const note = typeof body?.note === "string" ? body.note.trim() : "";

    if (!mongoose.isValidObjectId(workerId)) {
      return NextResponse.json(
        { message: "Please select a valid worker." },
        { status: 400 }
      );
    }

    if (!isValidDateStr(date)) {
      return NextResponse.json(
        { message: "Please select a valid date (YYYY-MM-DD)." },
        { status: 400 }
      );
    }

    if (status !== "full" && status !== "half" && status !== "absent") {
      return NextResponse.json(
        { message: "Invalid attendance status." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const exists = await LabourWorker.exists({ _id: workerId });
    if (!exists) {
      return NextResponse.json(
        { message: "Selected worker does not exist." },
        { status: 404 }
      );
    }

    const record = await LabourAttendance.findOneAndUpdate(
      { workerId, date },
      { $set: { location, status, note } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return NextResponse.json({ id: record._id.toString(), ok: true }, { status: 201 });
  } catch (error) {
    console.error("[admin/labour/attendance POST] Error:", error);
    return NextResponse.json(
      { message: "Failed to save attendance." },
      { status: 500 }
    );
  }
}
