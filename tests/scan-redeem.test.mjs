import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import path from "node:path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI || "";
if (!uri || (!uri.includes("127.0.0.1") && !uri.includes("localhost"))) {
  throw new Error(
    "Safety abort: tests may ONLY run against local MongoDB (127.0.0.1 / localhost)."
  );
}

if (!process.env.SCAN_SECRET) {
  throw new Error("SCAN_SECRET must be set in .env.local to run scan tests.");
}

const TEST_PORT = 3107;
const BASE_URL = process.env.TEST_BASE_URL || `http://127.0.0.1:${TEST_PORT}`;

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/scan/session`);
      if (res.status === 401 || res.status === 200) return;
    } catch {
      // keep polling
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("Timed out waiting for Next.js server to start.");
}

function extractCookie(setCookieHeader, cookieName) {
  if (!setCookieHeader) return null;
  const parts = setCookieHeader.split(";");
  const first = parts[0]?.trim() || "";
  if (!first.startsWith(`${cookieName}=`)) return null;
  return first;
}

async function run() {
  await mongoose.connect(uri);
  const db = mongoose.connection.db;

  const operatorsCol = db.collection("operators");
  const bookingsCol = db.collection("bookings");
  const scanLogsCol = db.collection("scanlogs");

  const runTag = crypto.randomBytes(4).toString("hex");
  const towerOpName = `TestTower_${runTag}`;
  const tsunamiOpName = `TestTsunami_${runTag}`;
  const lockOpName = `TestLock_${runTag}`;
  const pinHash = await bcrypt.hash("1234", 10);

  const createdOpIds = [];
  const createdPassIds = [];

  let serverProc = null;
  try {
    const [towerOpRes, tsunamiOpRes, lockOpRes] = await Promise.all([
      operatorsCol.insertOne({
        name: towerOpName,
        nameLower: towerOpName.toLowerCase(),
        rideSlug: "tower",
        pinHash,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      operatorsCol.insertOne({
        name: tsunamiOpName,
        nameLower: tsunamiOpName.toLowerCase(),
        rideSlug: "tsunami",
        pinHash,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      operatorsCol.insertOne({
        name: lockOpName,
        nameLower: lockOpName.toLowerCase(),
        rideSlug: "tower",
        pinHash,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    ]);

    createdOpIds.push(
      towerOpRes.insertedId,
      tsunamiOpRes.insertedId,
      lockOpRes.insertedId
    );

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
        {
          cwd: process.cwd(),
          env: { ...process.env },
          stdio: "ignore",
        }
      );
      await waitForServer(BASE_URL);
    }

    // 1. Rate-limit test: 5 wrong PIN attempts -> 6th blocked with 429
    for (let i = 1; i <= 5; i++) {
      const r = await fetch(`${BASE_URL}/api/scan/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: lockOpName, pin: "9999" }),
      });
      assert.equal(r.status, 401, `Expected 401 on wrong PIN try ${i}`);
    }
    const lockedRes = await fetch(`${BASE_URL}/api/scan/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: lockOpName, pin: "1234" }),
    });
    assert.equal(lockedRes.status, 429, "Expected 429 after 5 failed PIN attempts");
    console.log("PASS: PIN brute-force lockout (5 wrong tries -> 429)");

    // 2. Valid operator login & cookie verification
    const towerLogin = await fetch(`${BASE_URL}/api/scan/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: towerOpName, pin: "1234" }),
    });
    assert.equal(towerLogin.status, 200);
    const towerCookie = extractCookie(
      towerLogin.headers.get("set-cookie"),
      "naaz-scan"
    );
    assert.ok(towerCookie, "Tower operator must receive naaz-scan cookie");

    const tsunamiLogin = await fetch(`${BASE_URL}/api/scan/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: tsunamiOpName, pin: "1234" }),
    });
    assert.equal(tsunamiLogin.status, 200);
    const tsunamiCookie = extractCookie(
      tsunamiLogin.headers.get("set-cookie"),
      "naaz-scan"
    );
    assert.ok(tsunamiCookie, "Tsunami operator must receive naaz-scan cookie");

    const sessRes = await fetch(`${BASE_URL}/api/scan/session`, {
      headers: { Cookie: towerCookie },
    });
    assert.equal(sessRes.status, 200);
    const sessJson = await sessRes.json();
    assert.equal(sessJson.authenticated, true);
    assert.equal(sessJson.operator.rideSlug, "tower");
    console.log("PASS: Operator login & ride-locked session cookie");

    // Helper to create test pass
    const insertPass = async ({ items, status = "Confirmed", expiresAt = null }) => {
      const passToken = crypto.randomBytes(24).toString("hex");
      const doc = {
        id: `PASS_TEST_${crypto.randomBytes(4).toString("hex")}`,
        date: new Date(),
        tickets: items.map((i) => ({
          rideSlug: i.rideSlug,
          quantity: i.total,
          pricePaise: 0,
        })),
        totalPrice: 0,
        status,
        passToken,
        source: "counter",
        items,
        expiresAt,
        userName: "Test Guest",
        userEmail: "test@naazamusement.local",
        userPhone: "0000000000",
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const ins = await bookingsCol.insertOne(doc);
      createdPassIds.push(ins.insertedId);
      return passToken;
    };

    // 3. Valid scan + body rideSlug tampering check + scan until empty
    const multiToken = await insertPass({
      items: [
        { rideSlug: "tower", total: 2, used: 0 },
        { rideSlug: "tsunami", total: 1, used: 0 },
      ],
    });

    const scan1 = await fetch(`${BASE_URL}/api/scan/redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: towerCookie },
      body: JSON.stringify({ token: multiToken }),
    }).then((r) => r.json());
    assert.deepEqual(scan1, { ok: true, rideName: "Tower", remaining: 1 });
    console.log("PASS: Valid scan decrements ticket (remaining: 1)");

    // Tamper rideSlug in request body — must still redeem locked cookie ride ("tower")
    const scan2 = await fetch(`${BASE_URL}/api/scan/redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: towerCookie },
      body: JSON.stringify({ token: multiToken, rideSlug: "tsunami" }),
    }).then((r) => r.json());
    assert.deepEqual(scan2, { ok: true, rideName: "Tower", remaining: 0 });
    console.log("PASS: Body rideSlug ignored; cookie ride enforced (remaining: 0)");

    // Scan again when no tickets left
    const scanEmpty = await fetch(`${BASE_URL}/api/scan/redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: towerCookie },
      body: JSON.stringify({ token: multiToken }),
    }).then((r) => r.json());
    assert.deepEqual(scanEmpty, { ok: false, reason: "no_tickets_left" });
    console.log("PASS: Exhausted ride returns no_tickets_left");

    // 4. Wrong ride
    const towerOnlyToken = await insertPass({
      items: [{ rideSlug: "tower", total: 1, used: 0 }],
    });
    const wrongRide = await fetch(`${BASE_URL}/api/scan/redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: tsunamiCookie },
      body: JSON.stringify({ token: towerOnlyToken }),
    }).then((r) => r.json());
    assert.deepEqual(wrongRide, { ok: false, reason: "wrong_ride" });
    console.log("PASS: Wrong ride returns wrong_ride");

    // 5. Invalid token
    const invalidRes = await fetch(`${BASE_URL}/api/scan/redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: towerCookie },
      body: JSON.stringify({ token: "nonexistent_token_xyz_123" }),
    }).then((r) => r.json());
    assert.deepEqual(invalidRes, { ok: false, reason: "invalid" });
    console.log("PASS: Unknown token returns invalid");

    // 6. Expired pass
    const expiredToken = await insertPass({
      items: [{ rideSlug: "tower", total: 2, used: 0 }],
      expiresAt: new Date(Date.now() - 60_000),
    });
    const expiredRes = await fetch(`${BASE_URL}/api/scan/redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: towerCookie },
      body: JSON.stringify({ token: expiredToken }),
    }).then((r) => r.json());
    assert.deepEqual(expiredRes, { ok: false, reason: "expired" });
    console.log("PASS: Expired pass returns expired");

    // 7. Concurrency test: 10 parallel redeems on 1-ticket pass -> exactly 1 succeeds
    const raceToken = await insertPass({
      items: [{ rideSlug: "tower", total: 1, used: 0 }],
    });
    const raceResults = await Promise.all(
      Array.from({ length: 10 }, () =>
        fetch(`${BASE_URL}/api/scan/redeem`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: towerCookie },
          body: JSON.stringify({ token: raceToken }),
        }).then((r) => r.json())
      )
    );

    const successes = raceResults.filter((r) => r.ok === true);
    const failures = raceResults.filter(
      (r) => r.ok === false && r.reason === "no_tickets_left"
    );
    assert.equal(successes.length, 1, `Expected 1 winner, got ${successes.length}`);
    assert.equal(failures.length, 9, `Expected 9 no_tickets_left, got ${failures.length}`);

    const raceDoc = await bookingsCol.findOne({ passToken: raceToken });
    assert.equal(raceDoc.items[0].used, 1, "DB used count must equal 1");
    console.log("PASS: Concurrency test (10 parallel scans -> 1 win, 9 fail, used=1)");

    // 8. ScanLog verification
    const logs = await scanLogsCol
      .find({ operatorId: { $in: createdOpIds } })
      .toArray();
    assert.equal(logs.length, 16, `Expected 16 ScanLog rows, got ${logs.length}`);
    console.log("PASS: ScanLog recorded all 16 scan attempts accurately");
  } finally {
    if (serverProc) {
      serverProc.kill();
    }
    if (createdOpIds.length > 0) {
      await scanLogsCol.deleteMany({ operatorId: { $in: createdOpIds } });
      await operatorsCol.deleteMany({ _id: { $in: createdOpIds } });
    }
    if (createdPassIds.length > 0) {
      await bookingsCol.deleteMany({ _id: { $in: createdPassIds } });
    }
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
