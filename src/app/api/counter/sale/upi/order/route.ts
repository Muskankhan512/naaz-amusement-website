import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getRequestCounterStaff } from "@/lib/counter-auth";
import {
  hasTamperedPriceFields,
  priceCounterItems,
  TicketValidationError,
} from "@/lib/counter-pricing";
import {
  createRazorpayClient,
  getPublicRazorpayKeyId,
  isRazorpayTestMode,
} from "@/lib/razorpay";
import PendingUpiOrder from "@/models/PendingUpiOrder";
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
        { message: "Shift band hai. Pehle Shift shuru karein." },
        { status: 400 }
      );
    }

    const { items, totalPaise } = await priceCounterItems(body?.items);
    const razorpay = createRazorpayClient();

    const order = await razorpay.orders.create({
      amount: totalPaise,
      currency: "INR",
      receipt: `ctr_${Date.now()}`,
      notes: {
        source: "Naaz Counter UPI",
        staffId: staff.id,
        shiftId: openShift._id.toString(),
      },
    });

    await PendingUpiOrder.create({
      razorpayOrderId: order.id,
      counterStaffId: staff.id,
      counterStaffName: staff.name,
      shiftId: openShift._id,
      items,
      totalPaise,
      customerPhone,
      status: "pending",
    });

    return NextResponse.json(
      {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: getPublicRazorpayKeyId(),
        testMode: isRazorpayTestMode(),
        totalPaise,
        items,
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    if (error instanceof TicketValidationError) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }
    console.error("[counter/sale/upi/order] Error:", error);
    const message =
      error instanceof Error ? error.message : "UPI order nahi ban paya.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
