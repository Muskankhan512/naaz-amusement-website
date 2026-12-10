import { NextRequest, NextResponse } from "next/server";
import { getRequestOperator } from "@/lib/scan-auth";
import { resolveRideName } from "@/lib/pass";

export async function GET(request: NextRequest) {
  try {
    const operator = await getRequestOperator(request);
    if (!operator) {
      return NextResponse.json(
        { authenticated: false, operator: null },
        { status: 401, headers: { "Cache-Control": "no-store, private" } }
      );
    }

    const rideName = await resolveRideName(operator.rideSlug);
    return NextResponse.json(
      {
        authenticated: true,
        operator: {
          ...operator,
          rideName,
        },
      },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("[scan/session] Error:", error);
    return NextResponse.json(
      { authenticated: false, operator: null },
      { status: 500, headers: { "Cache-Control": "no-store, private" } }
    );
  }
}
