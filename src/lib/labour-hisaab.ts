export type LabourPayType = "daily" | "monthly";
export type LabourAttendanceStatus = "full" | "half" | "absent";
export type LabourTransactionType = "advance" | "payment";
export type LabourPaymentMode = "cash" | "upi" | "bank";
export type LabourIdType =
  | ""
  | "aadhaar"
  | "pan"
  | "voter"
  | "driving_license"
  | "other";

export type LabourHisaabSummary = {
  fullDays: number;
  halfDays: number;
  absentDays: number;
  earnedPaise: number;
  advancePaise: number;
  paymentPaise: number;
  givenPaise: number;
  balancePaise: number;
};

export type LabourTotalsSummary = {
  totalWorkers: number;
  activeWorkers: number;
  totalEarnedPaise: number;
  totalAdvancePaise: number;
  totalPaymentPaise: number;
  totalGivenPaise: number;
  totalBalancePaise: number;
};

export const MONTHLY_WAGE_DAYS = 30;

/**
 * Convert a rupees string or number into integer paise.
 * Returns null if blank, non-finite, or negative.
 */
export function parseRupeesToPaise(
  raw: string | number | null | undefined,
  options?: { allowZero?: boolean }
): number | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return null;
  const paise = Math.round(num * 100);
  if (!options?.allowZero && paise <= 0) return null;
  return paise;
}

export function paiseToRupeesInput(paise: number | null | undefined): string {
  if (typeof paise !== "number" || !Number.isFinite(paise)) return "";
  return String(paise / 100);
}

export function formatRupees(paise: number): string {
  const rupees = (Number.isFinite(paise) ? paise : 0) / 100;
  const hasFraction = Math.abs(rupees % 1) > 0.001;
  return `₹${rupees.toLocaleString("en-IN", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  })}`;
}

export function isValidDateStr(date: unknown): date is string {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

const VALID_ID_TYPES = new Set<string>([
  "",
  "aadhaar",
  "pan",
  "voter",
  "driving_license",
  "other",
]);

/**
 * Validate ID verification fields strictly:
 * only the last 4 digits are ever allowed (never full ID numbers or photos).
 */
export function validateIdVerification(
  rawIdType: unknown,
  rawIdLast4: unknown
):
  | { ok: true; idType: LabourIdType; idLast4: string }
  | { ok: false; error: string } {
  const idType = typeof rawIdType === "string" ? rawIdType.trim() : "";
  const idLast4 = typeof rawIdLast4 === "string" ? rawIdLast4.trim() : "";

  if (!VALID_ID_TYPES.has(idType)) {
    return { ok: false, error: "Please select a valid ID type." };
  }

  if (!idType && !idLast4) {
    return { ok: true, idType: "", idLast4: "" };
  }

  if (idType && !idLast4) {
    return {
      ok: false,
      error: "Please enter the last 4 digits of the ID.",
    };
  }

  if (!idType && idLast4) {
    return {
      ok: false,
      error: "Please select an ID type for those last 4 digits.",
    };
  }

  if (!/^\d{4}$/.test(idLast4)) {
    return {
      ok: false,
      error:
        "Only the last 4 digits (0-9) are allowed. Do not enter the full ID number.",
    };
  }

  return { ok: true, idType: idType as LabourIdType, idLast4 };
}

/**
 * Compute earned, given (advance + payment), and remaining balance in integer paise.
 * Daily workers: full day = rate, half day = rate / 2.
 * Monthly workers: pro-rated using a 30-day standard month.
 */
export function computeWorkerHisaab(
  worker: { payType: LabourPayType; ratePaise: number },
  attendances: Array<{ status: LabourAttendanceStatus }>,
  transactions: Array<{ type: LabourTransactionType; amountPaise: number }>
): LabourHisaabSummary {
  let fullDays = 0;
  let halfDays = 0;
  let absentDays = 0;

  for (const att of attendances) {
    if (att.status === "full") fullDays += 1;
    else if (att.status === "half") halfDays += 1;
    else if (att.status === "absent") absentDays += 1;
  }

  const effectiveDays = fullDays + halfDays * 0.5;
  const safeRate =
    Number.isFinite(worker.ratePaise) && worker.ratePaise >= 0
      ? worker.ratePaise
      : 0;

  const earnedPaise =
    worker.payType === "monthly"
      ? Math.round((effectiveDays * safeRate) / MONTHLY_WAGE_DAYS)
      : Math.round(effectiveDays * safeRate);

  let advancePaise = 0;
  let paymentPaise = 0;

  for (const tx of transactions) {
    const amount =
      Number.isFinite(tx.amountPaise) && tx.amountPaise > 0
        ? Math.round(tx.amountPaise)
        : 0;
    if (tx.type === "advance") advancePaise += amount;
    else if (tx.type === "payment") paymentPaise += amount;
  }

  const givenPaise = advancePaise + paymentPaise;
  const balancePaise = earnedPaise - givenPaise;

  return {
    fullDays,
    halfDays,
    absentDays,
    earnedPaise,
    advancePaise,
    paymentPaise,
    givenPaise,
    balancePaise,
  };
}

export function computeTotalHisaab(
  workers: Array<{ isActive: boolean; hisaab: LabourHisaabSummary }>
): LabourTotalsSummary {
  let activeWorkers = 0;
  let totalEarnedPaise = 0;
  let totalAdvancePaise = 0;
  let totalPaymentPaise = 0;

  for (const w of workers) {
    if (w.isActive) activeWorkers += 1;
    totalEarnedPaise += w.hisaab.earnedPaise;
    totalAdvancePaise += w.hisaab.advancePaise;
    totalPaymentPaise += w.hisaab.paymentPaise;
  }

  const totalGivenPaise = totalAdvancePaise + totalPaymentPaise;
  return {
    totalWorkers: workers.length,
    activeWorkers,
    totalEarnedPaise,
    totalAdvancePaise,
    totalPaymentPaise,
    totalGivenPaise,
    totalBalancePaise: totalEarnedPaise - totalGivenPaise,
  };
}
