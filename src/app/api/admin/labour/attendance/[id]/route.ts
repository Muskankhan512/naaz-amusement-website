import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import { isValidDateStr } from "@/lib/labour-hisaab";
import LabourAttendance from "@/models/LabourAttendance";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { message: "Invalid attendance ID." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ message: "Invalid payload." }, { status: 400 });
    }

    await connectToDatabase();

    const record = await LabourAttendance.findById(id);
    if (!record) {
      return NextResponse.json(
        { message: "Attendance entry not found." },
        { status: 404 }
      );
    }

    if ("date" in body) {
      if (!isValidDateStr(body.date)) {
        return NextResponse.json(
          { message: "Please select a valid date." },
          { status: 400 }
        );
      }
      record.date = body.date;
    }

    if ("location" in body) {
      record.location =
        typeof body.location === "string" ? body.location.trim() : "";
    }

    if ("status" in body) {
      if (
        body.status !== "full" &&
        body.status !== "half" &&
        body.status !== "absent"
      ) {
        return NextResponse.json(
          { message: "Invalid attendance status." },
          { status: 400 }
        );
      }
      record.status = body.status;
    }

    if ("note" in body) {
      record.note = typeof body.note === "string" ? body.note.trim() : "";
    }

    try {
      await record.save();
    } catch (err: unknown) {
      if (
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        (err as { code?: number }).code === 11000
      ) {
        return NextResponse.json(
          { message: "Attendance for this worker already exists on that date." },
          { status: 409 }
        );
      }
      throw err;
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/labour/attendance/[id] PATCH] Error:", error);
    return NextResponse.json(
      { message: "Failed to update attendance." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { message: "Invalid attendance ID." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const deleted = await LabourAttendance.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { message: "Attendance entry not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/labour/attendance/[id] DELETE] Error:", error);
    return NextResponse.json(
      { message: "Failed to delete attendance." },
      { status: 500 }
    );
  }
}
