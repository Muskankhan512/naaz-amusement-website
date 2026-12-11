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

if (
  !process.env.ADMIN_SECRET ||
  !process.env.ADMIN_EMAIL ||
  !process.env.COUNTER_SECRET ||
  !process.env.SCAN_SECRET
) {
  throw new Error(
    "ADMIN_SECRET, ADMIN_EMAIL, COUNTER_SECRET, and SCAN_SECRET must be set in .env.local."
  );
}

function hashAttemptKey(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

async function makeSignedAdminCookie() {
  const email = process.env.ADMIN_EMAIL.trim()
    .replace(/^['"]|['"]$/g, "")
    .toLowerCase();
  const payload = `${email}|${Date.now() + 3600_000}|${crypto.randomUUID()}`;
  const encoder = new TextEncoder();
  const key = await crypto.webcrypto.subtle.importKey(
    "raw",
    encoder.encode(process.env.ADMIN_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.webcrypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payload)
  );
  const sigHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `naaz-admin=${Buffer.from(payload, "utf8").toString("base64")}.${sigHex}`;
}

async function startServer(port) {
  const nextBin = path.join(
    process.cwd(),
    "node_modules",
    "next",
    "dist",
    "bin",
    "next"
  );
  const proc = spawn(
    process.execPath,
    [nextBin, "start", "-H", "127.0.0.1", "-p", String(port)],
    { cwd: process.cwd(), env: { ...process.env }, stdio: "ignore" }
  );

  const url = `http://127.0.0.1:${port}`;
  const start = Date.now();
  while (Date.now() - start < 20000) {
    try {
      const res = await fetch(`${url}/api/counter/session`);
      if (res.status === 401 || res.status === 200) {
        return { proc, url };
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  proc.kill();
  throw new Error(`Timed out starting Next server on port ${port}`);
}

async function run() {
  await mongoose.connect(uri);
  const db = mongoose.connection.db;

  const staffCol = db.collection("counterstaffs");
  const opCol = db.collection("operators");
  const attemptsCol = db.collection("loginattempts");

  const runTag = crypto.randomBytes(4).toString("hex");
  const staffName = `RlStaff_${runTag}`;
  const staffName2 = `RlStaffMulti_${runTag}`;
  const opName = `RlOp_${runTag}`;
  const createdStaffIds = [];
  const createdOpIds = [];
  const trackedAttemptHashes = [];

  const testIp = "203.0.113.10";
  const multiIps = [
    "198.51.100.1",
    "198.51.100.2",
    "198.51.100.3",
    "198.51.100.4",
    "198.51.100.5",
    "198.51.100.99",
  ];

  // Track attempt hashes for cleanup
  trackedAttemptHashes.push(
    hashAttemptKey(`counter:pair:${staffName.toLowerCase()}:${testIp}`),
    hashAttemptKey(`counter:name:${staffName.toLowerCase()}`),
    hashAttemptKey(`scan:pair:${opName.toLowerCase()}:${testIp}`),
    hashAttemptKey(`scan:name:${opName.toLowerCase()}`),
    hashAttemptKey(`counter:name:${staffName2.toLowerCase()}`)
  );
  for (const mip of multiIps) {
    trackedAttemptHashes.push(
      hashAttemptKey(`counter:pair:${staffName2.toLowerCase()}:${mip}`)
    );
  }

  let server1 = null;
  let server2 = null;

  try {
    const pinHash = await bcrypt.hash("739204", 10);
    const [s1, s2, o1] = await Promise.all([
      staffCol.insertOne({
        name: staffName,
        nameLower: staffName.toLowerCase(),
        pinHash,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      staffCol.insertOne({
        name: staffName2,
        nameLower: staffName2.toLowerCase(),
        pinHash,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
      opCol.insertOne({
        name: opName,
        nameLower: opName.toLowerCase(),
        rideSlug: "tower",
        pinHash,
        isWeakPin: false,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    ]);
    createdStaffIds.push(s1.insertedId, s2.insertedId);
    createdOpIds.push(o1.insertedId);

    server1 = await startServer(3110);
    const adminCookie = await makeSignedAdminCookie();

    // 1. Trivial PINs rejected for Counter Staff regardless of NODE_ENV
    for (const badPin of ["1234", "123456", "111111", "000000", "654321", "121212"]) {
      const r = await fetch(`${server1.url}/api/admin/counter-staff`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ name: `BadPin_${runTag}_${badPin}`, pin: badPin }),
      });
      assert.equal(r.status, 400, `Counter staff must reject trivial PIN ${badPin}`);
    }

    const strongCreate = await fetch(`${server1.url}/api/admin/counter-staff`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ name: `GoodPin_${runTag}`, pin: "482910" }),
    });
    assert.equal(strongCreate.status, 201);
    const createdStaff = await strongCreate.json();
    createdStaffIds.push(new mongoose.Types.ObjectId(createdStaff.id));

    const badRepin = await fetch(
      `${server1.url}/api/admin/counter-staff/${createdStaff.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({ pin: "111111" }),
      }
    );
    assert.equal(badRepin.status, 400);
    console.log("PASS: Counter staff trivial PINs rejected in current env");

    // 2. 5 wrong PINs on Instance #1 lock name+IP for Counter & Scan logins
    for (let i = 1; i <= 5; i++) {
      const r1 = await fetch(`${server1.url}/api/counter/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": testIp },
        body: JSON.stringify({ name: staffName, pin: "999999" }),
      });
      assert.equal(r1.status, 401);

      const r2 = await fetch(`${server1.url}/api/scan/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": testIp },
        body: JSON.stringify({ name: opName, pin: "999999" }),
      });
      assert.equal(r2.status, 401);
    }

    // Verify no raw IP is stored in loginattempts & TTL index exists
    const pairHash = hashAttemptKey(`counter:pair:${staffName.toLowerCase()}:${testIp}`);
    const pairDoc = await attemptsCol.findOne({ keyHash: pairHash });
    assert.ok(pairDoc && pairDoc.lockedUntil > new Date(), "Pair lock must be persisted in MongoDB");
    assert.equal(JSON.stringify(pairDoc).includes(testIp), false, "Raw IP must never be stored");
    const indexes = await attemptsCol.indexes();
    assert.ok(
      indexes.some((idx) => idx.key?.expiresAt === 1 && idx.expireAfterSeconds === 0),
      "TTL index on expiresAt must exist"
    );

    // 3. Kill Instance #1 and start fresh Instance #2 — lock must survive across instances!
    server1.proc.kill();
    server1 = null;
    server2 = await startServer(3111);

    const lockedCounterOnInstance2 = await fetch(`${server2.url}/api/counter/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": testIp },
      body: JSON.stringify({ name: staffName, pin: "739204" }),
    });
    assert.equal(lockedCounterOnInstance2.status, 429, "Counter lock must survive new instance");

    const lockedScanOnInstance2 = await fetch(`${server2.url}/api/scan/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": testIp },
      body: JSON.stringify({ name: opName, pin: "739204" }),
    });
    assert.equal(lockedScanOnInstance2.status, 429, "Scan lock must survive new instance");
    console.log("PASS: 5 wrong PINs lock survives across new server instance (no raw IP stored)");

    // 4. 20 wrong PINs across 5 different IPs locks the name globally across any IP for 30 min
    for (let ipIdx = 0; ipIdx < 5; ipIdx++) {
      for (let attempt = 0; attempt < 4; attempt++) {
        const res = await fetch(`${server2.url}/api/counter/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-forwarded-for": multiIps[ipIdx],
          },
          body: JSON.stringify({ name: staffName2, pin: "999999" }),
        });
        assert.equal(res.status, 401);
      }
    }

    const blockedBrandNewIp = await fetch(`${server2.url}/api/counter/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": multiIps[5],
      },
      body: JSON.stringify({ name: staffName2, pin: "739204" }),
    });
    assert.equal(
      blockedBrandNewIp.status,
      429,
      "20 wrong PINs across IPs must lock that name regardless of IP"
    );
    console.log("PASS: 20 wrong PINs per name locks globally across new IPs");

    // 5. Simulate lock window expiration -> correct login succeeds and resets name+IP counter
    const nameHash = hashAttemptKey(`counter:name:${staffName.toLowerCase()}`);
    await attemptsCol.updateMany(
      { keyHash: { $in: [pairHash, nameHash] } },
      {
        $set: {
          lockedUntil: new Date(Date.now() - 1000),
          windowStart: new Date(Date.now() - 20 * 60 * 1000),
        },
      }
    );

    const okAfterExpiry = await fetch(`${server2.url}/api/counter/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": testIp },
      body: JSON.stringify({ name: staffName, pin: "739204" }),
    });
    assert.equal(okAfterExpiry.status, 200, "Correct login after lock expiry must succeed");

    const clearedPairDoc = await attemptsCol.findOne({ keyHash: pairHash });
    assert.equal(clearedPairDoc, null, "Pair attempt record must reset on valid login");
    console.log("PASS: Correct login after lock window succeeds and resets counter");
  } finally {
    if (server1?.proc) server1.proc.kill();
    if (server2?.proc) server2.proc.kill();
    if (createdStaffIds.length) await staffCol.deleteMany({ _id: { $in: createdStaffIds } });
    if (createdOpIds.length) await opCol.deleteMany({ _id: { $in: createdOpIds } });
    if (trackedAttemptHashes.length) {
      await attemptsCol.deleteMany({ keyHash: { $in: trackedAttemptHashes } });
    }
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
