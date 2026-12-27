import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { getRequestAdminEmail, isRequestAdmin } from "@/lib/admin-auth";
import {
  computeTotalHisaab,
  computeWorkerHisaab,
  type LabourAttendanceStatus,
  type LabourPayType,
  type LabourTransactionType,
  validateIdVerification,
} from "@/lib/labour-hisaab";
import LabourWorker from "@/models/LabourWorker";
import LabourAttendance from "@/models/LabourAttendance";
import LabourTransaction from "@/models/LabourTransaction";

export async function GET(request: NextRequest) {
  try {
    if (!(await isRequestAdmin(request))) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const [workers, attendances, transactions] = await Promise.all([
      LabourWorker.find().sort({ isActive: -1, createdAt: -1 }).lean(),
      LabourAttendance.find().sort({ date: -1, createdAt: -1 }).lean(),
      LabourTransaction.find().sort({ date: -1, createdAt: -1 }).lean(),
    ]);

    const attByWorker = new Map<
      string,
      Array<{ status: LabourAttendanceStatus }>
    >();
    const txByWorker = new Map<
      string,
      Array<{ type: LabourTransactionType; amountPaise: number }>
    >();

    for (const a of attendances) {
      const wid = String(a.workerId);
      const list = attByWorker.get(wid) ?? [];
      list.push({ status: a.status as LabourAttendanceStatus });
      attByWorker.set(wid, list);
    }

    for (const t of transactions) {
      const wid = String(t.workerId);
      const list = txByWorker.get(wid) ?? [];
      list.push({
        type: t.type as LabourTransactionType,
        amountPaise: Number(t.amountPaise),
      });
      txByWorker.set(wid, list);
    }

    const workerMap = new Map<string, string>();
    const enrichedWorkers = workers.map((w) => {
      const id = String(w._id);
      workerMap.set(id, String(w.name));
      const payType: LabourPayType =
        w.payType === "monthly" ? "monthly" : "daily";
      const ratePaise = Number(w.ratePaise) || 0;
      const hisaab = computeWorkerHisaab(
        { payType, ratePaise },
        attByWorker.get(id) ?? [],
        txByWorker.get(id) ?? []
      );

      return {
        id,
        name: String(w.name),
        phone: String(w.phone || ""),
        role: String(w.role || ""),
        payType,
        ratePaise,
        isActive: Boolean(w.isActive),
        idType: String(w.idType || ""),
        idLast4: String(w.idLast4 || ""),
        idVerifiedBy: String(w.idVerifiedBy || ""),
        idVerifiedAt: w.idVerifiedAt ? new Date(w.idVerifiedAt).toISOString() : null,
        hisaab,
        createdAt: w.createdAt,
        updatedAt: w.updatedAt,
      };
    });

    const totals = computeTotalHisaab(enrichedWorkers);

    return NextResponse.json({
      workers: enrichedWorkers,
      totals,
      attendances: attendances.map((a) => ({
        id: String(a._id),
        workerId: String(a.workerId),
        workerName: workerMap.get(String(a.workerId)) || "Unknown",
        date: String(a.date),
        location: String(a.location || ""),
        status: String(a.status),
        note: String(a.note || ""),
        createdAt: a.createdAt,
      })),
      transactions: transactions.map((t) => ({
        id: String(t._id),
        workerId: String(t.workerId),
        workerName: workerMap.get(String(t.workerId)) || "Unknown",
        type: String(t.type),
        amountPaise: Number(t.amountPaise),
        date: String(t.date),
        location: String(t.location || ""),
        mode: String(t.mode || "cash"),
        note: String(t.note || ""),
        createdAt: t.createdAt,
      })),
    });
  } catch (error) {
    console.error("[admin/labour GET] Error:", error);
    return NextResponse.json(
      { message: "Failed to load labour records." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const adminEmail = await getRequestAdminEmail(request);
    if (!adminEmail) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const role = typeof body?.role === "string" ? body.role.trim() : "";
    const payType = body?.payType === "monthly" ? "monthly" : body?.payType === "daily" ? "daily" : null;
    const ratePaise = Number(body?.ratePaise);
    const isActive =
      typeof body?.isActive === "boolean" ? body.isActive : true;

    if (name.length < 2) {
      return NextResponse.json(
        { message: "Labour name must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (!payType) {
      return NextResponse.json(
        { message: "Please select Daily (Dehadi) or Monthly salary." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(ratePaise) || ratePaise < 0) {
      return NextResponse.json(
        { message: "Please enter a valid wage / salary amount." },
        { status: 400 }
      );
    }

    const idCheck = validateIdVerification(body?.idType, body?.idLast4);
    if (!idCheck.ok) {
      return NextResponse.json({ message: idCheck.error }, { status: 400 });
    }

    const hasVerifiedId = Boolean(idCheck.idType && idCheck.idLast4);

    await connectToDatabase();

    const created = await LabourWorker.create({
      name,
      phone,
      role,
      payType,
      ratePaise,
      isActive,
      idType: idCheck.idType,
      idLast4: idCheck.idLast4,
      idVerifiedBy: hasVerifiedId ? adminEmail : "",
      idVerifiedAt: hasVerifiedId ? new Date() : null,
    });

    return NextResponse.json(
      {
        id: created._id.toString(),
        name: created.name,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[admin/labour POST] Error:", error);
    return NextResponse.json(
      { message: "Failed to add labour." },
      { status: 500 }
    );
  }
}
