import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import { createRidePass, resolveRideName } from "@/lib/pass";
import Booking from "@/models/Booking";
import Sale from "@/models/Sale";

export async function POST(request: NextRequest) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const rawItems = Array.isArray(body?.items) ? body.items : [];
    const customPriceRupees =
      body?.totalRupees !== undefined && body?.totalRupees !== ""
        ? Number(body.totalRupees)
        : 0;
    const note = typeof body?.note === "string" ? body.note.trim().slice(0, 200) : "";
    const customerPhone =
      typeof body?.customerPhone === "string"
        ? body.customerPhone.replace(/\D/g, "").slice(-10)
        : "";

    if (rawItems.length === 0) {
      return NextResponse.json(
        { message: "Select at least one ride." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(customPriceRupees) || customPriceRupees < 0) {
      return NextResponse.json(
        { message: "Invalid price amount." },
        { status: 400 }
      );
    }

    const merged = new Map<string, number>();
    for (const row of rawItems) {
      const slug =
        typeof row?.rideSlug === "string"
          ? row.rideSlug.trim().toLowerCase()
          : "";
      const qty = Number(row?.quantity);
      if (!slug || !Number.isInteger(qty) || qty < 1 || qty > 100) {
        return NextResponse.json(
          { message: "Invalid ride or quantity." },
          { status: 400 }
        );
      }
      merged.set(slug, (merged.get(slug) || 0) + qty);
    }

    await connectToDatabase();

    const items = await Promise.all(
      Array.from(merged.entries()).map(async ([rideSlug, quantity]) => ({
        rideSlug,
        rideName: await resolveRideName(rideSlug),
        quantity,
        unitPricePaise: 0,
        lineTotalPaise: 0,
      }))
    );

    const totalPaise = Math.round(customPriceRupees * 100);

    const pass = await createRidePass({
      source: "admin",
      paymentMode: "free",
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
      paymentMode: "free",
      source: "admin",
      counterStaffName: "Admin",
      customerPhone,
      note,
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
      { status: 201 }
    );
  } catch (error) {
    console.error("[admin/free-pass POST] Error:", error);
    return NextResponse.json(
      { message: "Failed to create free/discounted pass" },
      { status: 500 }
    );
  }
}
