import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import { validateCounterPin } from "@/lib/counter-auth";
import CounterStaff from "@/models/CounterStaff";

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

    if (typeof body?.pin === "string" && body.pin.trim().length > 0) {
      const pin = body.pin.trim();
      const pinError = validateCounterPin(pin);
      if (pinError) {
        return NextResponse.json({ message: pinError }, { status: 400 });
      }
      updates.pinHash = await bcrypt.hash(pin, 10);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { message: "No valid fields to update." },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const updated = await CounterStaff.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .select("name isActive createdAt updatedAt")
      .lean();

    if (!updated || !("_id" in updated)) {
      return NextResponse.json(
        { message: "Counter staff not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: String(updated._id),
      name: String(updated.name),
      isActive: Boolean(updated.isActive),
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    });
  } catch (error) {
    console.error("[admin/counter-staff PATCH] Error:", error);
    return NextResponse.json(
      { message: "Failed to update counter staff" },
      { status: 500 }
    );
  }
}
