import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { isRequestAdmin } from "@/lib/admin-auth";
import { rides as defaultRides } from "@/lib/rides";
import Operator from "@/models/Operator";
import Ride from "@/models/Ride";

export async function GET(request: NextRequest) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const [operators, dbRides] = await Promise.all([
      Operator.find()
        .select("name rideSlug isActive createdAt updatedAt")
        .sort({ createdAt: -1 })
        .lean(),
      Ride.find().select("slug name nameHi").sort({ name: 1 }).lean(),
    ]);

    const rideOptions =
      dbRides.length > 0
        ? dbRides.map((r) => ({
            slug: String(r.slug),
            name: String(r.name),
            nameHi: r.nameHi ? String(r.nameHi) : "",
          }))
        : defaultRides.map((r) => ({
            slug: r.slug,
            name: r.name,
            nameHi: r.nameHi,
          }));

    const rideMap = new Map(rideOptions.map((r) => [r.slug, r.name]));

    return NextResponse.json({
      operators: operators.map((op) => ({
        id: String(op._id),
        name: op.name,
        rideSlug: op.rideSlug,
        rideName: rideMap.get(op.rideSlug) || op.rideSlug,
        isActive: Boolean(op.isActive),
        createdAt: op.createdAt,
        updatedAt: op.updatedAt,
      })),
      rides: rideOptions,
    });
  } catch (error) {
    console.error("[admin/operators GET] Error:", error);
    return NextResponse.json(
      { message: "Failed to load ride operators" },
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
    const rideSlug =
      typeof body?.rideSlug === "string"
        ? body.rideSlug.trim().toLowerCase()
        : "";
    const pin = typeof body?.pin === "string" ? body.pin.trim() : "";

    if (name.length < 2) {
      return NextResponse.json(
        { message: "Operator name must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (!/^[a-z0-9-]+$/.test(rideSlug)) {
      return NextResponse.json(
        { message: "Please select a valid ride." },
        { status: 400 }
      );
    }

    if (!/^\d{4,6}$/.test(pin)) {
      return NextResponse.json(
        { message: "PIN must be 4 to 6 digits." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const nameLower = name.toLowerCase();
    const existing = await Operator.findOne({ nameLower }).lean();
    if (existing) {
      return NextResponse.json(
        { message: "An operator with this name already exists." },
        { status: 409 }
      );
    }

    const pinHash = await bcrypt.hash(pin, 10);
    const created = await Operator.create({
      name,
      nameLower,
      rideSlug,
      pinHash,
      isActive: true,
    });

    return NextResponse.json(
      {
        id: created._id.toString(),
        name: created.name,
        rideSlug: created.rideSlug,
        isActive: created.isActive,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[admin/operators POST] Error:", error);
    return NextResponse.json(
      { message: "Failed to create operator" },
      { status: 500 }
    );
  }
}
