import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import path from "node:path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI || "";
if (
  !uri.startsWith("mongodb://127.0.0.1") &&
  !uri.startsWith("mongodb://localhost")
) {
  throw new Error(
    "Safety abort: MONGODB_URI must start with mongodb://127.0.0.1 or mongodb://localhost."
  );
}

if (!process.env.SCAN_SECRET || !process.env.COUNTER_SECRET) {
  throw new Error("SCAN_SECRET and COUNTER_SECRET must be set in .env.local.");
}

const TEST_PORT = 3108;
const BASE_URL = process.env.TEST_BASE_URL || `http://127.0.0.1:${TEST_PORT}`;

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/counter/session`);
      if (res.status === 401 || res.status === 200) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("Timed out waiting for Next.js server.");
}

function extractCookie(setCookieHeader, cookieName) {
  if (!setCookieHeader) return null;
  const first = setCookieHeader.split(";")[0]?.trim() || "";
  return first.startsWith(`${cookieName}=`) ? first : null;
}

async function run() {
  await mongoose.connect(uri);
  const db = mongoose.connection.db;

  const staffCol = db.collection("counterstaffs");
  const opCol = db.collection("operators");
  const shiftCol = db.collection("shifts");
  const saleCol = db.collection("sales");
  const bookingCol = db.collection("bookings");
  const pendingUpiCol = db.collection("pendingupiorders");
  const scanLogCol = db.collection("scanlogs");
  const ridesCol = db.collection("rides");

  const runTag = crypto.randomBytes(4).toString("hex");
  const staffName = `TestCounter_${runTag}`;
  const opName = `TestOp_${runTag}`;
  const staffPinHash = await bcrypt.hash("482910", 10);
  const opPinHash = await bcrypt.hash("1234", 10);

  let staffId;
  let opId;
  const createdShiftIds = [];
  const createdSaleIds = [];
  const createdBookingIds = [];
  const createdPendingOrderIds = [];
  let seededTowerRide = false;

  let serverProc = null;
  try {
    let towerRide = await ridesCol.findOne({ slug: "tower" });
    if (!towerRide) {
      await ridesCol.insertOne({
        slug: "tower",
        name: "Tower",
        nameHi: "टावर",
        thrill: "Extreme",
        minAge: 12,
        capacity: 24,
        pricePaise: 80000,
        duration: "4 min",
        tagline: "Test",
        description: "Test",
        image: "/tower.jpg",
        tint: "#210C6D",
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      towerRide = await ridesCol.findOne({ slug: "tower" });
      seededTowerRide = true;
    }
    const towerPricePaise = Number(towerRide.pricePaise);

    const [staffRes, opRes] = await Promise.all([
      staffCol.insertOne({
        name: staffName,
        nameLower: staffName.toLowerCase(),
        pinHash: staffPinHash,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      opCol.insertOne({
        name: opName,
        nameLower: opName.toLowerCase(),
        rideSlug: "tower",
        pinHash: opPinHash,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    ]);

    staffId = staffRes.insertedId;
    opId = opRes.insertedId;

    if (!process.env.TEST_BASE_URL) {
      const nextBin = path.join(
        process.cwd(),
        "node_modules",
        "next",
        "dist",
        "bin",
        "next"
      );
      serverProc = spawn(
        process.execPath,
        [nextBin, "start", "-H", "127.0.0.1", "-p", String(TEST_PORT)],
        { cwd: process.cwd(), env: { ...process.env }, stdio: "ignore" }
      );
      await waitForServer(BASE_URL);
    }

    // 1. Login counter staff + Phase 1 Tower operator
    const staffLogin = await fetch(`${BASE_URL}/api/counter/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: staffName, pin: "482910" }),
    });
    assert.equal(staffLogin.status, 200);
    const counterCookie = extractCookie(
      staffLogin.headers.get("set-cookie"),
      "naaz-counter"
    );
    assert.ok(counterCookie, "Expected naaz-counter cookie");

    const opLogin = await fetch(`${BASE_URL}/api/scan/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: opName, pin: "1234" }),
    });
    assert.equal(opLogin.status, 200);
    const scanCookie = extractCookie(
      opLogin.headers.get("set-cookie"),
      "naaz-scan"
    );
    assert.ok(scanCookie, "Expected naaz-scan cookie");

    // 2. Closed/missing shift cannot make sales
    const noShiftRes = await fetch(`${BASE_URL}/api/counter/sale/cash`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: counterCookie },
      body: JSON.stringify({ items: [{ rideSlug: "tower", quantity: 1 }] }),
    });
    assert.equal(noShiftRes.status, 400);
    console.log("PASS: Sale blocked when no open shift");

    // 3. Start shift
    const startShiftRes = await fetch(`${BASE_URL}/api/counter/shift/start`, {
      method: "POST",
      headers: { Cookie: counterCookie },
    });
    assert.equal(startShiftRes.status, 201);
    const shiftJson = await startShiftRes.json();
    const shiftId = shiftJson.shift.id;
    createdShiftIds.push(new mongoose.Types.ObjectId(shiftId));

    // 4. Price tamper rejection
    const tamperRes = await fetch(`${BASE_URL}/api/counter/sale/cash`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: counterCookie },
      body: JSON.stringify({
        items: [{ rideSlug: "tower", quantity: 1 }],
        pricePaise: 100,
      }),
    });
    assert.equal(tamperRes.status, 400);
    console.log("PASS: Staff price override rejected (400)");

    // 5. Cash sale creates valid pass that redeems in Phase 1 scanner + public /api/passes/[token]
    const cashRes = await fetch(`${BASE_URL}/api/counter/sale/cash`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: counterCookie },
      body: JSON.stringify({
        items: [{ rideSlug: "tower", quantity: 2 }],
        shiftId,
      }),
    });
    assert.equal(cashRes.status, 201);
    const cashData = await cashRes.json();
    assert.equal(cashData.ok, true);
    assert.equal(cashData.totalPaise, towerPricePaise * 2);
    assert.ok(cashData.passToken);
    assert.ok(cashData.qrCode.startsWith("data:image/png;base64,"));

    const cashSaleDoc = await saleCol.findOne({ passToken: cashData.passToken });
    assert.ok(cashSaleDoc);
    createdSaleIds.push(cashSaleDoc._id);
    createdBookingIds.push(cashSaleDoc.bookingId);

    const publicPassRes = await fetch(
      `${BASE_URL}/api/passes/${cashData.passToken}`
    );
    assert.equal(publicPassRes.status, 200);
    const publicPassJson = await publicPassRes.json();
    assert.equal(publicPassJson.items[0].remaining, 2);

    const redeemRes = await fetch(`${BASE_URL}/api/scan/redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: scanCookie },
      body: JSON.stringify({ token: cashData.passToken }),
    });
    const redeemJson = await redeemRes.json();
    assert.deepEqual(redeemJson, { ok: true, rideName: "Tower", remaining: 1 });
    console.log("PASS: Cash sale creates valid pass & redeems in Phase 1 scanner");

    // 6. Staff cannot edit or delete a sale
    const patchRes = await fetch(
      `${BASE_URL}/api/counter/sales/${cashSaleDoc._id.toString()}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: counterCookie },
        body: JSON.stringify({ totalPaise: 0 }),
      }
    );
    assert.equal(patchRes.status, 403);
    const delRes = await fetch(
      `${BASE_URL}/api/counter/sales/${cashSaleDoc._id.toString()}`,
      {
        method: "DELETE",
        headers: { Cookie: counterCookie },
      }
    );
    assert.equal(delRes.status, 403);
    console.log("PASS: Counter staff cannot edit or delete sales (403)");

    // 7. UPI sale without valid Razorpay signature creates NO pass
    const fakeOrderId = `order_test_${runTag}`;
    const pendingIns = await pendingUpiCol.insertOne({
      razorpayOrderId: fakeOrderId,
      counterStaffId: staffId,
      counterStaffName: staffName,
      shiftId: new mongoose.Types.ObjectId(shiftId),
      items: [
        {
          rideSlug: "tower",
          rideName: "Tower",
          quantity: 1,
          unitPricePaise: towerPricePaise,
          lineTotalPaise: towerPricePaise,
        },
      ],
      totalPaise: towerPricePaise,
      customerPhone: "",
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    createdPendingOrderIds.push(pendingIns.insertedId);

    const badSigRes = await fetch(`${BASE_URL}/api/counter/sale/upi/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: counterCookie },
      body: JSON.stringify({
        razorpay_order_id: fakeOrderId,
        razorpay_payment_id: "pay_fake_123",
        razorpay_signature: "0".repeat(64),
      }),
    });
    assert.equal(badSigRes.status, 400);
    const badSigJson = await badSigRes.json();
    assert.equal(badSigJson.ok, false);

    const saleAfterBadSig = await saleCol.findOne({ razorpayOrderId: fakeOrderId });
    assert.equal(saleAfterBadSig, null, "No sale may exist after invalid signature");
    console.log("PASS: UPI sale without valid signature creates NO pass");

    // 8. If RAZORPAY_KEY_SECRET is present locally, verify valid HMAC signature succeeds
    if (process.env.RAZORPAY_KEY_SECRET) {
      const paymentId = `pay_valid_${runTag}`;
      const validSig = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${fakeOrderId}|${paymentId}`)
        .digest("hex");
      const goodUpiRes = await fetch(`${BASE_URL}/api/counter/sale/upi/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: counterCookie },
        body: JSON.stringify({
          razorpay_order_id: fakeOrderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: validSig,
        }),
      });
      assert.equal(goodUpiRes.status, 201);
      const goodUpiJson = await goodUpiRes.json();
      assert.equal(goodUpiJson.ok, true);
      const upiSaleDoc = await saleCol.findOne({ razorpayOrderId: fakeOrderId });
      assert.ok(upiSaleDoc);
      createdSaleIds.push(upiSaleDoc._id);
      createdBookingIds.push(upiSaleDoc.bookingId);
      console.log("PASS: Valid Razorpay HMAC signature creates UPI pass");
    }

    // 9. Close shift -> verify expected cash matches cash sale total, and closed shift blocks new sales
    const closeRes = await fetch(`${BASE_URL}/api/counter/shift/close`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: counterCookie },
      body: JSON.stringify({ countedCashPaise: towerPricePaise * 2 }),
    });
    assert.equal(closeRes.status, 200);
    const closeJson = await closeRes.json();
    assert.equal(closeJson.shift.expectedCashPaise, towerPricePaise * 2);
    assert.equal(closeJson.shift.hasMismatch, false);

    const closedSaleRes = await fetch(`${BASE_URL}/api/counter/sale/cash`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: counterCookie },
      body: JSON.stringify({
        items: [{ rideSlug: "tower", quantity: 1 }],
        shiftId,
      }),
    });
    assert.equal(closedSaleRes.status, 400);
    console.log("PASS: Closed shift records expected vs counted & blocks new sales");
  } finally {
    if (serverProc) serverProc.kill();
    if (opId) await scanLogCol.deleteMany({ operatorId: opId });
    if (opId) await opCol.deleteMany({ _id: opId });
    if (staffId) await staffCol.deleteMany({ _id: staffId });
    if (createdShiftIds.length) await shiftCol.deleteMany({ _id: { $in: createdShiftIds } });
    if (createdSaleIds.length) await saleCol.deleteMany({ _id: { $in: createdSaleIds } });
    if (createdBookingIds.length) await bookingCol.deleteMany({ _id: { $in: createdBookingIds } });
    if (createdPendingOrderIds.length) {
      await pendingUpiCol.deleteMany({ _id: { $in: createdPendingOrderIds } });
    }
    if (seededTowerRide) await ridesCol.deleteOne({ slug: "tower" });
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
