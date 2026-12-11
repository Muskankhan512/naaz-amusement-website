import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";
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

function hashKey(raw) {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

async function startServer(port, extraEnv = {}) {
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
    {
      cwd: process.cwd(),
      env: { ...process.env, ...extraEnv },
      stdio: "ignore",
    }
  );
  const url = `http://127.0.0.1:${port}`;
  const start = Date.now();
  while (Date.now() - start < 20000) {
    try {
      const res = await fetch(`${url}/api/counter/session`);
      if (res.status > 0) return { proc, url };
    } catch {
      // wait
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  proc.kill();
  throw new Error(`Timed out starting Next server on port ${port}`);
}

async function run() {
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  const attemptsCol = db.collection("loginattempts");

  const runTag = crypto.randomBytes(4).toString("hex");
  const testEmail = `fp_${runTag}@example.com`;
  const fpIp1 = "198.51.100.11";
  const fpIp2 = "198.51.100.12";
  const fpIpBulk = "198.51.100.13";
  const inqIp = "198.51.100.14";

  const trackedHashes = [
    hashKey(`forgot-pw:email:${testEmail}`),
    hashKey(`forgot-pw:ip:${fpIp1}`),
    hashKey(`forgot-pw:ip:${fpIp2}`),
    hashKey(`forgot-pw:ip:${fpIpBulk}`),
    hashKey(`inquiry:ip:${inqIp}`),
  ];
  for (let i = 1; i <= 11; i++) {
    trackedHashes.push(hashKey(`forgot-pw:email:bulk_${i}_${runTag}@example.com`));
  }

  let serverNormal = null;
  let serverBadEnv = null;
  let serverBadPreviewDb = null;

  try {
    // --- TEST 1: MongoDB-backed forgot-password & inquiries rate limits ---
    serverNormal = await startServer(3112);

    // 1a. Forgot-password: 3 requests per email per hour
    for (let i = 1; i <= 3; i++) {
      const r = await fetch(`${serverNormal.url}/api/auth/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": fpIp1,
        },
        body: JSON.stringify({ email: testEmail, password: "password123" }),
      });
      assert.equal(r.status, 404, `Try ${i} should reach lookup (404)`);
    }
    // 4th request for same email from a different IP -> 429
    const fpEmailLocked = await fetch(`${serverNormal.url}/api/auth/forgot-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": fpIp2,
      },
      body: JSON.stringify({ email: testEmail, password: "password123" }),
    });
    assert.equal(fpEmailLocked.status, 429);

    // 1b. Forgot-password: 10 requests per IP per hour across distinct emails
    for (let i = 1; i <= 10; i++) {
      const r = await fetch(`${serverNormal.url}/api/auth/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": fpIpBulk,
        },
        body: JSON.stringify({
          email: `bulk_${i}_${runTag}@example.com`,
          password: "password123",
        }),
      });
      assert.equal(r.status, 404);
    }
    const fpIpLocked = await fetch(`${serverNormal.url}/api/auth/forgot-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": fpIpBulk,
      },
      body: JSON.stringify({
        email: `bulk_11_${runTag}@example.com`,
        password: "password123",
      }),
    });
    assert.equal(fpIpLocked.status, 429);

    // 1c. Inquiries: 5 per IP per hour -> 6th returns 429
    for (let i = 1; i <= 5; i++) {
      const r = await fetch(`${serverNormal.url}/api/inquiries`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": inqIp,
        },
        body: JSON.stringify({ name: "a" }),
      });
      assert.equal(r.status, 400);
    }
    const inqLocked = await fetch(`${serverNormal.url}/api/inquiries`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": inqIp,
      },
      body: JSON.stringify({ name: "a" }),
    });
    assert.equal(inqLocked.status, 429);

    // Verify no raw IP or email stored in loginattempts
    const sampleDocs = await attemptsCol
      .find({ keyHash: { $in: trackedHashes } })
      .toArray();
    const serialized = JSON.stringify(sampleDocs);
    assert.equal(serialized.includes(fpIp1), false);
    assert.equal(serialized.includes(inqIp), false);
    assert.equal(serialized.includes(testEmail), false);
    console.log("PASS: MongoDB rate limits for forgot-password & inquiries (no raw IP/email stored)");

    serverNormal.proc.kill();
    serverNormal = null;

    // --- TEST 2 (Req 3): Production guard fails closed on missing/short secrets (< 32 chars) & no fallback ---
    serverBadEnv = await startServer(3113, {
      NODE_ENV: "production",
      SCAN_SECRET: "too_short_scan_secret",
      COUNTER_SECRET: "too_short_counter_secret",
      ADMIN_SECRET: "too_short_admin_secret",
      USER_SECRET: "",
      ADMIN_EMAIL: "",
    });

    const scanFailClosed = await fetch(`${serverBadEnv.url}/api/scan/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "any", pin: "123456" }),
    });
    assert.equal(scanFailClosed.status, 500, "scan/login must fail closed when SCAN_SECRET < 32 chars");

    const counterFailClosed = await fetch(`${serverBadEnv.url}/api/counter/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "any", pin: "482910" }),
    });
    assert.equal(counterFailClosed.status, 500, "counter/login must fail closed when COUNTER_SECRET < 32 chars");

    const authFailClosed = await fetch(`${serverBadEnv.url}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "a@b.com", password: "password123" }),
    });
    assert.equal(authFailClosed.status, 500, "auth/login must fail closed when secrets/ADMIN_EMAIL invalid");

    // Verify no USER_SECRET fallback to ADMIN_SECRET in env-guard
    const envGuardUrl = pathToFileURL(
      path.join(process.cwd(), "src", "lib", "env-guard.ts")
    ).href;
    const { requireSigningSecret } = await import(envGuardUrl);
    const savedUserSecret = process.env.USER_SECRET;
    process.env.USER_SECRET = "";
    assert.throws(() => requireSigningSecret("USER_SECRET"));
    process.env.USER_SECRET = savedUserSecret;
    console.log("PASS: Production secret guards fail closed (<32 chars / missing) with no fallback");

    serverBadEnv.proc.kill();
    serverBadEnv = null;

    // --- TEST 3 (Req 4): Preview DB guard refuses non-_staging database ---
    serverBadPreviewDb = await startServer(3114, {
      VERCEL_ENV: "preview",
      MONGODB_URI: "mongodb://127.0.0.1:27017/naaz_amusement",
    });

    const previewRefused = await fetch(`${serverBadPreviewDb.url}/api/locations`);
    assert.equal(
      previewRefused.status,
      500,
      "VERCEL_ENV=preview must refuse non-_staging DB"
    );

    const mongoModUrl = pathToFileURL(
      path.join(process.cwd(), "src", "lib", "mongodb.ts")
    ).href;
    const { extractDatabaseNameFromUri } = await import(mongoModUrl);
    assert.equal(
      extractDatabaseNameFromUri(
        "mongodb+srv://u:p@cluster0.abc.mongodb.net/naaz_amusement_staging?retryWrites=true"
      ),
      "naaz_amusement_staging"
    );
    assert.equal(
      extractDatabaseNameFromUri("mongodb://127.0.0.1:27017/naaz_amusement").endsWith("_staging"),
      false
    );
    console.log("PASS: VERCEL_ENV=preview refuses non-_staging DB and parses DB names cleanly");
  } finally {
    if (serverNormal?.proc) serverNormal.proc.kill();
    if (serverBadEnv?.proc) serverBadEnv.proc.kill();
    if (serverBadPreviewDb?.proc) serverBadPreviewDb.proc.kill();
    if (trackedHashes.length) {
      await attemptsCol.deleteMany({ keyHash: { $in: trackedHashes } });
    }
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
