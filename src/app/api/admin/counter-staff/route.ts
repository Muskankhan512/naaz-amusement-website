import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import { validateCounterPin } from "@/lib/counter-auth";
import CounterStaff from "@/models/CounterStaff";

export async function GET(request: NextRequest) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const list = await CounterStaff.find()
      .select("name isActive createdAt updatedAt")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      staff: list.map((s) => ({
        id: String(s._id),
        name: String(s.name),
        isActive: Boolean(s.isActive),
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      })),
    });
  } catch (error) {
    console.error("[admin/counter-staff GET] Error:", error);
    return NextResponse.json(
      { message: "Failed to load counter staff" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const pin = typeof body?.pin === "string" ? body.pin.trim() : "";

    if (name.length < 2) {
      return NextResponse.json(
        { message: "Staff name must be at least 2 characters." },
        { status: 400 }
      );
    }

    const pinError = validateCounterPin(pin);
    if (pinError) {
      return NextResponse.json({ message: pinError }, { status: 400 });
    }

    await connectToDatabase();
    const nameLower = name.toLowerCase();
    const existing = await CounterStaff.findOne({ nameLower }).lean();
    if (existing) {
      return NextResponse.json(
        { message: "Counter staff with this name already exists." },
        { status: 409 }
      );
    }

    const pinHash = await bcrypt.hash(pin, 10);
    const created = await CounterStaff.create({
      name,
      nameLower,
      pinHash,
      isActive: true,
    });

    return NextResponse.json(
      {
        id: created._id.toString(),
        name: created.name,
        isActive: created.isActive,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[admin/counter-staff POST] Error:", error);
    return NextResponse.json(
      { message: "Failed to create counter staff" },
      { status: 500 }
    );
  }
}
