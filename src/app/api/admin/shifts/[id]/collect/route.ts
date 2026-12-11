import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getServerAdminStatus, isRequestAdmin } from "@/lib/admin-auth";
import Shift from "@/models/Shift";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const amountRupees = Number(body?.amountRupees);
    const note = typeof body?.note === "string" ? body.note.trim().slice(0, 200) : "";

    if (!Number.isFinite(amountRupees) || amountRupees <= 0) {
      return NextResponse.json(
        { message: "Enter a valid positive amount in Rs." },
        { status: 400 }
      );
    }

    const amountPaise = Math.round(amountRupees * 100);
    const { adminEmail } = await getServerAdminStatus();

    await connectToDatabase();
    const shift = await Shift.findById(id);
    if (!shift) {
      return NextResponse.json({ message: "Shift not found." }, { status: 404 });
    }

    shift.collections.push({
      amountPaise,
      note,
      collectedAt: new Date(),
      collectedBy: adminEmail || "Admin",
    });

    if (shift.status === "closed" && typeof shift.countedCashPaise === "number") {
      const collectedTotalPaise = shift.collections.reduce(
        (sum: number, c: { amountPaise?: number }) => sum + Number(c.amountPaise || 0),
        0
      );
      const netExpected = Math.max(
        0,
        Number(shift.expectedCashPaise || 0) - collectedTotalPaise
      );
      shift.cashDifferencePaise = shift.countedCashPaise - netExpected;
    }

    await shift.save();

    return NextResponse.json({ ok: true, shiftId: shift._id.toString() });
  } catch (error) {
    console.error("[admin/shifts collect POST] Error:", error);
    return NextResponse.json(
      { message: "Failed to record cash collection" },
      { status: 500 }
    );
  }
}
