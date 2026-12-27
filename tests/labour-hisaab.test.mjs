import test from "node:test";
import assert from "node:assert/strict";
import {
  computeTotalHisaab,
  computeWorkerHisaab,
  formatRupees,
  isValidDateStr,
  paiseToRupeesInput,
  parseRupeesToPaise,
  validateIdVerification,
} from "../src/lib/labour-hisaab.ts";

test("parseRupeesToPaise and paiseToRupeesInput handle decimals and empty safely", () => {
  assert.equal(parseRupeesToPaise("500"), 50000);
  assert.equal(parseRupeesToPaise("50.50"), 5050);
  assert.equal(parseRupeesToPaise("0", { allowZero: true }), 0);
  assert.equal(parseRupeesToPaise("0"), null);
  assert.equal(parseRupeesToPaise(""), null);
  assert.equal(parseRupeesToPaise("   "), null);
  assert.equal(parseRupeesToPaise("-10"), null);
  assert.equal(parseRupeesToPaise("abc"), null);
  assert.equal(paiseToRupeesInput(50000), "500");
  assert.equal(paiseToRupeesInput(5050), "50.5");
  assert.equal(paiseToRupeesInput(0), "0");
});

test("formatRupees formats Indian currency cleanly", () => {
  assert.equal(formatRupees(50000), "₹500");
  assert.equal(formatRupees(1500000), "₹15,000");
  assert.equal(formatRupees(5050), "₹50.50");
});

test("validateIdVerification allows only last 4 digits and rejects full IDs", () => {
  assert.deepEqual(validateIdVerification("", ""), {
    ok: true,
    idType: "",
    idLast4: "",
  });
  assert.deepEqual(validateIdVerification("aadhaar", "1234"), {
    ok: true,
    idType: "aadhaar",
    idLast4: "1234",
  });
  assert.equal(validateIdVerification("aadhaar", "123456789012").ok, false);
  assert.equal(validateIdVerification("pan", "ABCDE1234F").ok, false);
  assert.equal(validateIdVerification("aadhaar", "123").ok, false);
  assert.equal(validateIdVerification("aadhaar", "12a4").ok, false);
  assert.equal(validateIdVerification("aadhaar", "").ok, false);
  assert.equal(validateIdVerification("", "1234").ok, false);
  assert.equal(validateIdVerification("passport_fake", "1234").ok, false);
});

test("isValidDateStr validates strict calendar YYYY-MM-DD dates", () => {
  assert.equal(isValidDateStr("2026-12-27"), true);
  assert.equal(isValidDateStr("2026-02-28"), true);
  assert.equal(isValidDateStr("2026-02-30"), false);
  assert.equal(isValidDateStr("27-12-2026"), false);
  assert.equal(isValidDateStr(""), false);
});

test("computeWorkerHisaab calculates daily (dehadi) wages correctly", () => {
  const result = computeWorkerHisaab(
    { payType: "daily", ratePaise: 50000 }, // ₹500/day
    [
      { status: "full" },
      { status: "full" },
      { status: "half" },
      { status: "absent" },
    ],
    [
      { type: "advance", amountPaise: 40000 }, // ₹400
      { type: "payment", amountPaise: 30000 }, // ₹300
    ]
  );

  assert.equal(result.fullDays, 2);
  assert.equal(result.halfDays, 1);
  assert.equal(result.absentDays, 1);
  assert.equal(result.earnedPaise, 125000); // 2.5 * ₹500 = ₹1250
  assert.equal(result.advancePaise, 40000);
  assert.equal(result.paymentPaise, 30000);
  assert.equal(result.givenPaise, 70000);
  assert.equal(result.balancePaise, 55000); // ₹550 baaki
});

test("computeWorkerHisaab calculates monthly (÷30) wages and negative advance balance", () => {
  const result = computeWorkerHisaab(
    { payType: "monthly", ratePaise: 1500000 }, // ₹15,000/month => ₹500/day
    [
      { status: "full" },
      { status: "full" },
      { status: "half" },
    ],
    [
      { type: "advance", amountPaise: 200000 }, // ₹2,000
    ]
  );

  assert.equal(result.earnedPaise, 125000); // (2.5 * 15000) / 30 = ₹1250
  assert.equal(result.givenPaise, 200000);
  assert.equal(result.balancePaise, -75000); // ₹750 extra advance
});

test("computeTotalHisaab sums multiple workers accurately", () => {
  const totals = computeTotalHisaab([
    {
      isActive: true,
      hisaab: {
        fullDays: 2,
        halfDays: 0,
        absentDays: 0,
        earnedPaise: 100000,
        advancePaise: 20000,
        paymentPaise: 30000,
        givenPaise: 50000,
        balancePaise: 50000,
      },
    },
    {
      isActive: false,
      hisaab: {
        fullDays: 1,
        halfDays: 1,
        absentDays: 1,
        earnedPaise: 75000,
        advancePaise: 75000,
        paymentPaise: 0,
        givenPaise: 75000,
        balancePaise: 0,
      },
    },
  ]);

  assert.deepEqual(totals, {
    totalWorkers: 2,
    activeWorkers: 1,
    totalEarnedPaise: 175000,
    totalAdvancePaise: 95000,
    totalPaymentPaise: 30000,
    totalGivenPaise: 125000,
    totalBalancePaise: 50000,
  });
});
