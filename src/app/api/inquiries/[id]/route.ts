import { NextRequest, NextResponse } from "next/server";
import * as z from "zod";
import { connectToDatabase } from "@/lib/mongodb";
import Inquiry from "@/models/Inquiry";
import { INQUIRY_STATUSES } from "@/lib/inquiry-status";
import { isRequestAdmin } from "@/lib/admin-auth";

const updateInquirySchema = z
  .object({
    status: z.enum(INQUIRY_STATUSES).optional(),
    adminNotes: z.string().max(5000).optional(),
  })
  .refine(
    (val) => val.status !== undefined || val.adminNotes !== undefined,
    { message: "At least one field (status or adminNotes) must be provided." }
  );

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const isAdmin = await isRequestAdmin(req);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    await connectToDatabase();
    const inquiry = await Inquiry.findOne({ id }).lean();

    if (!inquiry) {
      return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
    }

    return NextResponse.json({
      ...inquiry,
      status: inquiry.status === "Closed" ? "Completed" : inquiry.status,
    });
  } catch (error: unknown) {
    console.error("Inquiry GET [id] error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch inquiry";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const isAdmin = await isRequestAdmin(req);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const rawBody = await req.json().catch(() => null);
    if (!rawBody || typeof rawBody !== "object") {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const parsed = updateInquirySchema.safeParse(rawBody);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "Invalid update payload";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    await connectToDatabase();

    const updateFields: Record<string, unknown> = {};
    if (parsed.data.status !== undefined) {
      updateFields.status = parsed.data.status;
    }
    if (parsed.data.adminNotes !== undefined) {
      updateFields.adminNotes = parsed.data.adminNotes.trim();
    }

    const updated = await Inquiry.findOneAndUpdate(
      { id },
      { $set: updateFields },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
    }

    return NextResponse.json({
      ...updated,
      status: updated.status === "Closed" ? "Completed" : updated.status,
    });
  } catch (error: unknown) {
    console.error("Inquiry PATCH error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to update inquiry";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const isAdmin = await isRequestAdmin(req);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    await connectToDatabase();

    const deleted = await Inquiry.findOneAndDelete({ id }).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, id });
  } catch (error: unknown) {
    console.error("Inquiry DELETE error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to delete inquiry";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
