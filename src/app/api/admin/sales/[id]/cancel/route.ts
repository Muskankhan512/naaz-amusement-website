import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getServerAdminStatus, isRequestAdmin } from "@/lib/admin-auth";
import Booking from "@/models/Booking";
import Sale from "@/models/Sale";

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
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";

    if (reason.length < 3) {
      return NextResponse.json(
        { message: "Cancellation reason is required (min 3 characters)." },
        { status: 400 }
      );
    }

    const { adminEmail } = await getServerAdminStatus();

    await connectToDatabase();
    const sale = await Sale.findById(id);
    if (!sale) {
      return NextResponse.json({ message: "Sale not found." }, { status: 404 });
    }

    if (sale.status === "cancelled") {
      return NextResponse.json(
        { message: "Sale is already cancelled." },
        { status: 400 }
      );
    }

    sale.status = "cancelled";
    sale.cancelReason = reason;
    sale.cancelledAt = new Date();
    sale.cancelledBy = adminEmail || "Admin";
    await sale.save();

    // Immediately invalidate its pass so Phase 1 /api/scan/redeem rejects it
    await Booking.updateOne(
      { _id: sale.bookingId },
      { $set: { status: "Void" } }
    );

    return NextResponse.json({
      ok: true,
      saleId: sale._id.toString(),
      status: sale.status,
      cancelReason: sale.cancelReason,
      cancelledAt: sale.cancelledAt,
    });
  } catch (error) {
    console.error("[admin/sales cancel POST] Error:", error);
    return NextResponse.json(
      { message: "Failed to cancel sale" },
      { status: 500 }
    );
  }
}
