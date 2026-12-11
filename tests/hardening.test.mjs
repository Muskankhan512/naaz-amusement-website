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

if (!process.env.ADMIN_SECRET || !process.env.ADMIN_EMAIL || !process.env.COUNTER_SECRET || !process.env.SCAN_SECRET) {
  throw new Error(
    "ADMIN_SECRET, ADMIN_EMAIL, COUNTER_SECRET, and SCAN_SECRET must be set in .env.local."
  );
}

const TEST_PORT = 3109;
const BASE_URL = process.env.TEST_BASE_URL || `http://127.0.0.1:${TEST_PORT}`;

async function makeSignedAdminCookie() {
  const email = process.env.ADMIN_EMAIL.trim().replace(/^['"]|['"]$/g, "").toLowerCase();
  const payload = `${email}|${Date.now() + 3600_000}|${crypto.randomUUID()}`;
  const encoder = new TextEncoder();
  const key = await crypto.webcrypto.subtle.importKey(
    "raw",
    encoder.encode(process.env.ADMIN_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.webcrypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const sigHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const token = `${Buffer.from(payload, "utf8").toString("base64")}.${sigHex}`;
  return `naaz-admin=${token}`;
}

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
  throw new Error("Timed out waiting for server.");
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
  const ridesCol = db.collection("rides");

  const runTag = crypto.randomBytes(4).toString("hex");
  const staffName = `HardStaff_${runTag}`;
  const legacyOpName = `HardLegacyOp_${runTag}`;
  const strongOpName = `HardStrongOp_${runTag}`;
  const staffPinHash = await bcrypt.hash("482910", 10);
  const weakOpHash = await bcrypt.hash("1234", 10);

  let staffId;
  let legacyOpId;
  const createdOpIds = [];
  const createdShiftIds = [];
  const createdSaleIds = [];
  const createdBookingIds = [];
  let seededTower = false;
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
      seededTower = true;
    }

    const [staffRes, legacyOpRes] = await Promise.all([
      staffCol.insertOne({
        name: staffName,
        nameLower: staffName.toLowerCase(),
        pinHash: staffPinHash,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      // Legacy operator without isWeakPin field and with 4-digit weak PIN "1234"
      opCol.insertOne({
        name: legacyOpName,
        nameLower: legacyOpName.toLowerCase(),
        rideSlug: "tower",
        pinHash: weakOpHash,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    ]);

    staffId = staffRes.insertedId;
    legacyOpId = legacyOpRes.insertedId;
    createdOpIds.push(legacyOpId);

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

    const adminCookie = await makeSignedAdminCookie();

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
    assert.ok(counterCookie);

    const startShift = await fetch(`${BASE_URL}/api/counter/shift/start`, {
      method: "POST",
      headers: { Cookie: counterCookie },
    });
    assert.equal(startShift.status, 201);
    const shiftId = (await startShift.json()).shift.id;
    createdShiftIds.push(new mongoose.Types.ObjectId(shiftId));

    // --- TEST 1: Quantity validation on Counter Sale & Free Pass ---
    const badPayloads = [
      [],
      [{ rideSlug: "tower", quantity: 0 }],
      [{ rideSlug: "tower", quantity: -1 }],
      [{ rideSlug: "tower", quantity: 1.5 }],
      [{ rideSlug: "tower", quantity: 21 }],
      [
        { rideSlug: "tower", quantity: 12 },
        { rideSlug: "tower", quantity: 9 },
      ],
    ];

    for (const items of badPayloads) {
      const cRes = await fetch(`${BASE_URL}/api/counter/sale/cash`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: counterCookie },
        body: JSON.stringify({ items, shiftId }),
      });
      assert.equal(
        cRes.status,
        400,
        `Counter cash must reject ${JSON.stringify(items)}`
      );

      const fRes = await fetch(`${BASE_URL}/api/admin/free-pass`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ items, totalRupees: 0 }),
      });
      assert.equal(
        fRes.status,
        400,
        `Free pass must reject ${JSON.stringify(items)}`
      );
    }

    const zeroCounterJson = await fetch(`${BASE_URL}/api/counter/sale/cash`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: counterCookie },
      body: JSON.stringify({ items: [{ rideSlug: "tower", quantity: 0 }], shiftId }),
    }).then((r) => r.json());
    assert.equal(zeroCounterJson.message, "Kam se kam 1 ticket chuno");

    // Quantity 20 allowed
    const maxCounterRes = await fetch(`${BASE_URL}/api/counter/sale/cash`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: counterCookie },
      body: JSON.stringify({ items: [{ rideSlug: "tower", quantity: 20 }], shiftId }),
    });
    assert.equal(maxCounterRes.status, 201);
    const maxCounterData = await maxCounterRes.json();
    const sDoc1 = await saleCol.findOne({ passToken: maxCounterData.passToken });
    createdSaleIds.push(sDoc1._id);
    createdBookingIds.push(sDoc1.bookingId);

    const maxFreeRes = await fetch(`${BASE_URL}/api/admin/free-pass`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ items: [{ rideSlug: "tower", quantity: 20 }], totalRupees: 0 }),
    });
    assert.equal(maxFreeRes.status, 201);
    const maxFreeData = await maxFreeRes.json();
    const sDoc2 = await saleCol.findOne({ passToken: maxFreeData.passToken });
    createdSaleIds.push(sDoc2._id);
    createdBookingIds.push(sDoc2.bookingId);
    console.log("PASS: Counter & Free Pass quantity validation (0, <0, float, >20 rejected; <=20 allowed)");

    // --- TEST 2: Operator 6-digit non-trivial PINs & legacy weak-PIN warning ---
    for (const badPin of ["1234", "123456", "111111", "000000", "654321", "234567", "121212"]) {
      const opFail = await fetch(`${BASE_URL}/api/admin/operators`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({
          name: `${strongOpName}_${badPin}`,
          rideSlug: "tower",
          pin: badPin,
        }),
      });
      assert.equal(opFail.status, 400, `Operator create must reject PIN ${badPin}`);
    }

    const opOkRes = await fetch(`${BASE_URL}/api/admin/operators`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        name: strongOpName,
        rideSlug: "tower",
        pin: "482910",
      }),
    });
    assert.equal(opOkRes.status, 201);
    const strongOpJson = await opOkRes.json();
    assert.equal(strongOpJson.isWeakPin, false);
    createdOpIds.push(new mongoose.Types.ObjectId(strongOpJson.id));

    // Existing legacy operator ("1234") still logs in!
    const legacyLogin = await fetch(`${BASE_URL}/api/scan/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: legacyOpName, pin: "1234" }),
    });
    assert.equal(legacyLogin.status, 200, "Existing legacy operator must keep working");

    // Admin list shows isWeakPin: true for legacy weak operator
    const opsListRes = await fetch(`${BASE_URL}/api/admin/operators`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(opsListRes.status, 200);
    const opsList = (await opsListRes.json()).operators;
    const legacyRow = opsList.find((o) => o.id === legacyOpId.toString());
    const strongRow = opsList.find((o) => o.id === strongOpJson.id);
    assert.equal(legacyRow.isWeakPin, true, "Legacy weak operator must be flagged");
    assert.equal(strongRow.isWeakPin, false);

    // Re-PIN rejects weak PIN
    const repinFail = await fetch(
      `${BASE_URL}/api/admin/operators/${legacyOpId.toString()}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ pin: "111111" }),
      }
    );
    assert.equal(repinFail.status, 400);

    // Re-PIN accepts strong 6-digit PIN and clears isWeakPin
    const repinOk = await fetch(
      `${BASE_URL}/api/admin/operators/${legacyOpId.toString()}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ pin: "739204" }),
      }
    );
    assert.equal(repinOk.status, 200);
    assert.equal((await repinOk.json()).isWeakPin, false);
    console.log("PASS: Operator 6-digit non-trivial PIN enforced, legacy operator works + flagged");

    // --- TEST 3: /api/db-reset returns 404 unless ALLOW_DB_RESET === "true" ---
    const dbResetRes = await fetch(`${BASE_URL}/api/db-reset`, {
      method: "POST",
      headers: { Cookie: adminCookie },
    });
    assert.equal(dbResetRes.status, 404, "/api/db-reset must return 404 without ALLOW_DB_RESET=true");
    console.log("PASS: /api/db-reset returns 404 even with Admin cookie when ALLOW_DB_RESET is not 'true'");
  } finally {
    if (serverProc) serverProc.kill();
    if (createdOpIds.length) await opCol.deleteMany({ _id: { $in: createdOpIds } });
    if (staffId) await staffCol.deleteMany({ _id: staffId });
    if (createdShiftIds.length) await shiftCol.deleteMany({ _id: { $in: createdShiftIds } });
    if (createdSaleIds.length) await saleCol.deleteMany({ _id: { $in: createdSaleIds } });
    if (createdBookingIds.length) await bookingCol.deleteMany({ _id: { $in: createdBookingIds } });
    if (seededTower) await ridesCol.deleteOne({ slug: "tower" });
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
