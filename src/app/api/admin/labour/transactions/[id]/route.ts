import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import { isValidDateStr } from "@/lib/labour-hisaab";
import LabourTransaction from "@/models/LabourTransaction";

const VALID_MODES = new Set(["cash", "upi", "bank"]);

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
      return NextResponse.json({ message: "Invalid entry ID." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ message: "Invalid payload." }, { status: 400 });
    }

    await connectToDatabase();

    const tx = await LabourTransaction.findById(id);
    if (!tx) {
      return NextResponse.json({ message: "Entry not found." }, { status: 404 });
    }

    if ("type" in body) {
      if (body.type !== "advance" && body.type !== "payment") {
        return NextResponse.json({ message: "Invalid type." }, { status: 400 });
      }
      tx.type = body.type;
    }

    if ("amountPaise" in body) {
      const amountPaise = Number(body.amountPaise);
      if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
        return NextResponse.json(
          { message: "Amount must be greater than 0." },
          { status: 400 }
        );
      }
      tx.amountPaise = amountPaise;
    }

    if ("date" in body) {
      if (!isValidDateStr(body.date)) {
        return NextResponse.json(
          { message: "Please select a valid date." },
          { status: 400 }
        );
      }
      tx.date = body.date;
    }

    if ("location" in body) {
      tx.location =
        typeof body.location === "string" ? body.location.trim() : "";
    }

    if ("mode" in body) {
      if (typeof body.mode !== "string" || !VALID_MODES.has(body.mode)) {
        return NextResponse.json(
          { message: "Invalid payment mode." },
          { status: 400 }
        );
      }
      tx.mode = body.mode;
    }

    if ("note" in body) {
      tx.note = typeof body.note === "string" ? body.note.trim() : "";
    }

    await tx.save();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/labour/transactions/[id] PATCH] Error:", error);
    return NextResponse.json(
      { message: "Failed to update entry." },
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
      return NextResponse.json({ message: "Invalid entry ID." }, { status: 400 });
    }

    await connectToDatabase();

    const deleted = await LabourTransaction.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: "Entry not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/labour/transactions/[id] DELETE] Error:", error);
    return NextResponse.json(
      { message: "Failed to delete entry." },
      { status: 500 }
    );
  }
}
