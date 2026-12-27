import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { getRequestAdminEmail, isRequestAdmin } from "@/lib/admin-auth";
import { validateIdVerification } from "@/lib/labour-hisaab";
import LabourWorker from "@/models/LabourWorker";
import LabourAttendance from "@/models/LabourAttendance";
import LabourTransaction from "@/models/LabourTransaction";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const adminEmail = await getRequestAdminEmail(request);
    if (!adminEmail) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ message: "Invalid worker ID." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ message: "Invalid payload." }, { status: 400 });
    }

    await connectToDatabase();

    const worker = await LabourWorker.findById(id);
    if (!worker) {
      return NextResponse.json({ message: "Labour not found." }, { status: 404 });
    }

    if ("name" in body) {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (name.length < 2) {
        return NextResponse.json(
          { message: "Labour name must be at least 2 characters." },
          { status: 400 }
        );
      }
      worker.name = name;
    }

    if ("phone" in body) {
      worker.phone = typeof body.phone === "string" ? body.phone.trim() : "";
    }

    if ("role" in body) {
      worker.role = typeof body.role === "string" ? body.role.trim() : "";
    }

    if ("payType" in body) {
      if (body.payType !== "daily" && body.payType !== "monthly") {
        return NextResponse.json(
          { message: "Invalid pay type." },
          { status: 400 }
        );
      }
      worker.payType = body.payType;
    }

    if ("ratePaise" in body) {
      const ratePaise = Number(body.ratePaise);
      if (!Number.isInteger(ratePaise) || ratePaise < 0) {
        return NextResponse.json(
          { message: "Please enter a valid wage / salary amount." },
          { status: 400 }
        );
      }
      worker.ratePaise = ratePaise;
    }

    if ("isActive" in body) {
      if (typeof body.isActive !== "boolean") {
        return NextResponse.json(
          { message: "Invalid active status." },
          { status: 400 }
        );
      }
      worker.isActive = body.isActive;
    }

    if ("idType" in body || "idLast4" in body) {
      const nextIdType = "idType" in body ? body.idType : worker.idType;
      const nextIdLast4 = "idLast4" in body ? body.idLast4 : worker.idLast4;
      const idCheck = validateIdVerification(nextIdType, nextIdLast4);
      if (!idCheck.ok) {
        return NextResponse.json({ message: idCheck.error }, { status: 400 });
      }

      const changed =
        idCheck.idType !== worker.idType || idCheck.idLast4 !== worker.idLast4;

      worker.idType = idCheck.idType;
      worker.idLast4 = idCheck.idLast4;

      if (!idCheck.idType && !idCheck.idLast4) {
        worker.idVerifiedBy = "";
        worker.idVerifiedAt = null;
      } else if (changed || !worker.idVerifiedAt) {
        // Server always records who checked and when.
        worker.idVerifiedBy = adminEmail;
        worker.idVerifiedAt = new Date();
      }
    }

    await worker.save();
    return NextResponse.json({ id: worker._id.toString(), ok: true });
  } catch (error) {
    console.error("[admin/labour/[id] PATCH] Error:", error);
    return NextResponse.json(
      { message: "Failed to update labour." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ message: "Invalid worker ID." }, { status: 400 });
    }

    await connectToDatabase();

    const deleted = await LabourWorker.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: "Labour not found." }, { status: 404 });
    }

    await Promise.all([
      LabourAttendance.deleteMany({ workerId: id }),
      LabourTransaction.deleteMany({ workerId: id }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/labour/[id] DELETE] Error:", error);
    return NextResponse.json(
      { message: "Failed to delete labour." },
      { status: 500 }
    );
  }
}
