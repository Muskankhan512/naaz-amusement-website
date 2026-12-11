import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getRequestCounterStaff } from "@/lib/counter-auth";
import {
  hasTamperedPriceFields,
  priceCounterItems,
  TicketValidationError,
} from "@/lib/counter-pricing";
import { createRidePass } from "@/lib/pass";
import Booking from "@/models/Booking";
import Sale from "@/models/Sale";
import Shift from "@/models/Shift";

export async function POST(request: NextRequest) {
  try {
    const staff = await getRequestCounterStaff(request);
    if (!staff) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (hasTamperedPriceFields(body)) {
      return NextResponse.json(
        { message: "Counter staff price ya discount nahi badal sakte." },
        { status: 400 }
      );
    }

    const customerPhone =
      typeof body?.customerPhone === "string"
        ? body.customerPhone.replace(/\D/g, "").slice(-10)
        : "";

    await connectToDatabase();

    // Enforce active open shift
    const shiftQuery: Record<string, unknown> = {
      counterStaffId: staff.id,
      status: "open",
    };
    if (typeof body?.shiftId === "string" && body.shiftId.trim()) {
      shiftQuery._id = body.shiftId.trim();
    }

    const openShift = await Shift.findOne(shiftQuery).sort({ startedAt: -1 });
    if (!openShift) {
      return NextResponse.json(
        { message: "Shift band hai. Naya sale karne ke liye pehle Shift shuru karein." },
        { status: 400 }
      );
    }

    const { items, totalPaise } = await priceCounterItems(body?.items);

    const pass = await createRidePass({
      source: "counter",
      paymentMode: "cash",
      counterStaffId: staff.id,
      shiftId: openShift._id.toString(),
      items: items.map((i) => ({ rideSlug: i.rideSlug, total: i.quantity })),
      totalPrice: Math.round(totalPaise / 100),
      userPhone: customerPhone || "0000000000",
      status: "Confirmed",
      generateQr: true,
    });

    const sale = await Sale.create({
      bookingId: pass._id,
      passToken: pass.passToken,
      items,
      totalPaise,
      paymentMode: "cash",
      source: "counter",
      counterStaffId: staff.id,
      counterStaffName: staff.name,
      shiftId: openShift._id,
      customerPhone,
      status: "completed",
    });

    await Booking.updateOne(
      { _id: pass._id },
      { $set: { saleId: sale._id } }
    );

    return NextResponse.json(
      {
        ok: true,
        saleId: sale._id.toString(),
        passToken: pass.passToken,
        passUrl: `/pass/${pass.passToken}`,
        qrCode: pass.qrCode,
        totalPaise,
        items,
      },
      { status: 201, headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof TicketValidationError) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }
    const message =
      error instanceof Error ? error.message : "Cash sale save nahi hua.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
