import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import { isValidDateStr } from "@/lib/labour-hisaab";
import LabourWorker from "@/models/LabourWorker";
import LabourTransaction from "@/models/LabourTransaction";

const VALID_MODES = new Set(["cash", "upi", "bank"]);

export async function POST(request: NextRequest) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const workerId = typeof body?.workerId === "string" ? body.workerId : "";
    const type = body?.type;
    const amountPaise = Number(body?.amountPaise);
    const date = body?.date;
    const location =
      typeof body?.location === "string" ? body.location.trim() : "";
    const mode =
      typeof body?.mode === "string" && VALID_MODES.has(body.mode)
        ? body.mode
        : "cash";
    const note = typeof body?.note === "string" ? body.note.trim() : "";

    if (!mongoose.isValidObjectId(workerId)) {
      return NextResponse.json(
        { message: "Please select a valid worker." },
        { status: 400 }
      );
    }

    if (type !== "advance" && type !== "payment") {
      return NextResponse.json(
        { message: "Type must be advance or payment." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      return NextResponse.json(
        { message: "Please enter an amount greater than 0." },
        { status: 400 }
      );
    }

    if (!isValidDateStr(date)) {
      return NextResponse.json(
        { message: "Please select a valid date." },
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

    const created = await LabourTransaction.create({
      workerId,
      type,
      amountPaise,
      date,
      location,
      mode,
      note,
    });

    return NextResponse.json(
      { id: created._id.toString(), ok: true },
      { status: 201 }
    );
  } catch (error) {
    console.error("[admin/labour/transactions POST] Error:", error);
    return NextResponse.json(
      { message: "Failed to save entry." },
      { status: 500 }
    );
  }
}
