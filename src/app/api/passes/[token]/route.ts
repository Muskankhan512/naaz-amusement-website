import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { resolveRideName } from "@/lib/pass";
import Booking from "@/models/Booking";
import QRCode from "qrcode";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const cleanToken = typeof token === "string" ? token.trim() : "";

    if (!cleanToken) {
      return NextResponse.json({ message: "Pass not found" }, { status: 404 });
    }

    await connectToDatabase();

    const doc = (await Booking.findOne({ passToken: cleanToken })
      .select("id status items expiresAt qrCode createdAt")
      .lean()) as {
      id: string;
      status: string;
      items?: { rideSlug: string; total: number; used: number }[];
      expiresAt?: Date | null;
      qrCode?: string | null;
      createdAt?: Date;
    } | null;

    if (!doc) {
      return NextResponse.json({ message: "Pass not found" }, { status: 404 });
    }

    const now = new Date();
    const isExpired =
      doc.status === "Expired" ||
      (doc.expiresAt ? new Date(doc.expiresAt) <= now : false);
    const isVoid = doc.status === "Void";

    const qrCode =
      doc.qrCode ||
      (await QRCode.toDataURL(cleanToken, {
        errorCorrectionLevel: "M",
        width: 320,
        margin: 2,
      }));

    const items = await Promise.all(
      (doc.items || []).map(async (it) => ({
        rideSlug: it.rideSlug,
        rideName: await resolveRideName(it.rideSlug),
        total: Number(it.total || 0),
        used: Number(it.used || 0),
        remaining: Math.max(0, Number(it.total || 0) - Number(it.used || 0)),
      }))
    );

    return NextResponse.json(
      {
        passId: doc.id,
        status: isVoid ? "Void" : isExpired ? "Expired" : doc.status,
        qrCode,
        items,
        expiresAt: doc.expiresAt ?? null,
        createdAt: doc.createdAt ?? null,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("[passes GET] Error:", error);
    return NextResponse.json(
      { message: "Failed to load pass" },
      { status: 500 }
    );
  }
}
