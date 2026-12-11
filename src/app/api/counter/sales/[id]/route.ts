import { NextResponse } from "next/server";

function rejectMutation() {
  return NextResponse.json(
    { message: "Counter staff cannot edit or delete sales." },
    { status: 403 }
  );
}

export async function PUT() {
  return rejectMutation();
}

export async function PATCH() {
  return rejectMutation();
}

export async function DELETE() {
  return rejectMutation();
}
