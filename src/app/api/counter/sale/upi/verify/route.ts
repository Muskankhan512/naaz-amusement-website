import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getRequestCounterStaff } from "@/lib/counter-auth";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { createRidePass } from "@/lib/pass";
import Booking from "@/models/Booking";
import PendingUpiOrder from "@/models/PendingUpiOrder";
import Sale from "@/models/Sale";
import Shift from "@/models/Shift";

export async function POST(request: NextRequest) {
  try {
    const staff = await getRequestCounterStaff(request);
    if (!staff) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const razorpay_order_id =
      typeof body?.razorpay_order_id === "string"
        ? body.razorpay_order_id.trim()
        : "";
    const razorpay_payment_id =
      typeof body?.razorpay_payment_id === "string"
        ? body.razorpay_payment_id.trim()
        : "";
    const razorpay_signature =
      typeof body?.razorpay_signature === "string"
        ? body.razorpay_signature.trim()
        : "";

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        { ok: false, message: "UPI payment verification details adhure hain." },
        { status: 400 }
      );
    }

    // Verify HMAC-SHA256 signature strictly on server with RAZORPAY_KEY_SECRET
    const validSig = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!validSig) {
      return NextResponse.json(
        { ok: false, message: "UPI signature galat hai. Pass nahi banega." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Ensure order belongs to this staff and hasn't already been claimed
    const pendingOrder = await PendingUpiOrder.findOneAndUpdate(
      {
        razorpayOrderId: razorpay_order_id,
        counterStaffId: staff.id,
        status: "pending",
      },
      {
        $set: {
          status: "paid",
          razorpayPaymentId: razorpay_payment_id,
        },
      },
      { new: true }
    );

    if (!pendingOrder) {
      return NextResponse.json(
        {
          ok: false,
          message: "Order nahi mila ya pehle hi verify ho chuka hai.",
        },
        { status: 404 }
      );
    }

    // Verify shift is still open
    const shift = await Shift.findOne({
      _id: pendingOrder.shiftId,
      counterStaffId: staff.id,
      status: "open",
    });

    if (!shift) {
      return NextResponse.json(
        { ok: false, message: "Shift band ho chuki hai." },
        { status: 400 }
      );
    }

    const pass = await createRidePass({
      source: "counter",
      paymentMode: "upi",
      counterStaffId: staff.id,
      shiftId: shift._id.toString(),
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      items: pendingOrder.items.map(
        (i: { rideSlug: string; quantity: number }) => ({
          rideSlug: i.rideSlug,
          total: i.quantity,
        })
      ),
      totalPrice: Math.round(pendingOrder.totalPaise / 100),
      userPhone: pendingOrder.customerPhone || "0000000000",
      status: "Confirmed",
      generateQr: true,
    });

    const sale = await Sale.create({
      bookingId: pass._id,
      passToken: pass.passToken,
      items: pendingOrder.items,
      totalPaise: pendingOrder.totalPaise,
      paymentMode: "upi",
      source: "counter",
      counterStaffId: staff.id,
      counterStaffName: staff.name,
      shiftId: shift._id,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      customerPhone: pendingOrder.customerPhone || "",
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
        totalPaise: pendingOrder.totalPaise,
        items: pendingOrder.items,
      },
      { status: 201, headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[counter/sale/upi/verify] Error:", error);
    return NextResponse.json(
      { ok: false, message: "UPI payment verify karne mein dikkat aayi." },
      { status: 500 }
    );
  }
}
