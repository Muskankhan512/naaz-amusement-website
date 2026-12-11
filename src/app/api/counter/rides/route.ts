import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getRequestCounterStaff } from "@/lib/counter-auth";
import { getAuthoritativeRides } from "@/lib/counter-pricing";

export async function GET(request: NextRequest) {
  try {
    const staff = await getRequestCounterStaff(request);
    if (!staff) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const rides = await getAuthoritativeRides();

    return NextResponse.json(
      { rides },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[counter/rides] Error:", error);
    return NextResponse.json(
      { message: "Rides load nahi ho payi." },
      { status: 500 }
    );
  }
}
