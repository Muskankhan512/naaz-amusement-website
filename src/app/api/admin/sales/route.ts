import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import Sale from "@/models/Sale";

export async function GET(request: NextRequest) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const sales = await Sale.find().sort({ createdAt: -1 }).limit(100).lean();

    return NextResponse.json(
      {
        sales: sales.map((s) => ({
          id: String(s._id),
          passToken: String(s.passToken),
          items: s.items || [],
          totalPaise: Number(s.totalPaise || 0),
          paymentMode: String(s.paymentMode),
          source: String(s.source || "counter"),
          counterStaffName: String(s.counterStaffName || ""),
          customerPhone: String(s.customerPhone || ""),
          note: String(s.note || ""),
          status: String(s.status || "completed"),
          cancelReason: s.cancelReason ? String(s.cancelReason) : null,
          cancelledAt: s.cancelledAt ?? null,
          cancelledBy: s.cancelledBy ? String(s.cancelledBy) : null,
          createdAt: s.createdAt,
        })),
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[admin/sales GET] Error:", error);
    return NextResponse.json(
      { message: "Failed to load sales" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  return NextResponse.json(
    { message: "Sales are append-only and cannot be deleted. Use cancel with reason." },
    { status: 405 }
  );
}
