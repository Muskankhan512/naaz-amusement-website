import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import { validateOperatorPin } from "@/lib/scan-auth";
import Operator from "@/models/Operator";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json().catch(() => null);

    const updates: Record<string, unknown> = {};

    if (typeof body?.isActive === "boolean") {
      updates.isActive = body.isActive;
    }

    if (typeof body?.rideSlug === "string" && body.rideSlug.trim()) {
      const slug = body.rideSlug.trim().toLowerCase();
      if (!/^[a-z0-9-]+$/.test(slug)) {
        return NextResponse.json(
          { message: "Invalid ride slug." },
          { status: 400 }
        );
      }
      updates.rideSlug = slug;
    }

    if (typeof body?.pin === "string" && body.pin.trim().length > 0) {
      const pin = body.pin.trim();
      const pinError = validateOperatorPin(pin);
      if (pinError) {
        return NextResponse.json({ message: pinError }, { status: 400 });
      }
      updates.pinHash = await bcrypt.hash(pin, 10);
      updates.isWeakPin = false;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { message: "No valid fields to update." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const updated = await Operator.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .select("name rideSlug isActive isWeakPin createdAt updatedAt")
      .lean();

    if (!updated || !("_id" in updated)) {
      return NextResponse.json(
        { message: "Operator not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: String(updated._id),
      name: String(updated.name),
      rideSlug: String(updated.rideSlug),
      isActive: Boolean(updated.isActive),
      isWeakPin: Boolean(updated.isWeakPin),
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    });
  } catch (error) {
    console.error("[admin/operators PATCH] Error:", error);
    return NextResponse.json(
      { message: "Failed to update operator" },
      { status: 500 }
    );
  }
}
