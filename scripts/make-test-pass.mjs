import fs from "node:fs";
import { register } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const srcDir = path.join(repoRoot, "src");

// Safety guard: refuse to run against anything except local MongoDB
const mongoUri = process.env.MONGODB_URI || "";
if (!mongoUri || (!mongoUri.includes("127.0.0.1") && !mongoUri.includes("localhost"))) {
  console.error(
    "Refusing to run: MONGODB_URI must point to 127.0.0.1 or localhost in .env.local."
  );
  process.exit(1);
}

// Parse CLI arguments like: tower=2 tsunami=1
const rawArgs = process.argv.slice(2);
if (rawArgs.length === 0) {
  console.error(
    "Usage: node --env-file=.env.local scripts/make-test-pass.mjs tower=2 tsunami=1"
  );
  process.exit(1);
}

const itemMap = new Map();
for (const arg of rawArgs) {
  const match = arg.match(/^([a-zA-Z0-9-]+)=(\d+)$/);
  if (!match) {
    console.error(`Invalid argument "${arg}". Expected format: rideSlug=quantity (e.g. tower=2).`);
    process.exit(1);
  }
  const rideSlug = match[1].trim().toLowerCase();
  const qty = Number(match[2]);
  if (!Number.isInteger(qty) || qty < 1) {
    console.error(`Invalid quantity for "${rideSlug}": must be >= 1.`);
    process.exit(1);
  }
  itemMap.set(rideSlug, (itemMap.get(rideSlug) || 0) + qty);
}

const items = Array.from(itemMap.entries()).map(([rideSlug, total]) => ({
  rideSlug,
  total,
}));

// Register lightweight ESM resolver for `@/*` tsconfig paths & extensionless `.ts` imports
const loaderSource = `
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const srcDir = ${JSON.stringify(srcDir)};

function resolveCandidate(basePath) {
  for (const candidate of [
    basePath,
    basePath + ".ts",
    basePath + ".tsx",
    basePath + ".mjs",
    basePath + ".js",
    path.join(basePath, "index.ts"),
    path.join(basePath, "index.tsx"),
  ]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href;
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const resolved = resolveCandidate(path.join(srcDir, specifier.slice(2)));
    if (resolved) return nextResolve(resolved, context);
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const resolved = resolveCandidate(path.resolve(parentDir, specifier));
    if (resolved) return nextResolve(resolved, context);
  }
  return nextResolve(specifier, context);
}
`;

register(
  `data:text/javascript;base64,${Buffer.from(loaderSource, "utf8").toString("base64")}`,
  pathToFileURL(import.meta.url)
);

const { default: mongoose } = await import("mongoose");
const { connectToDatabase } = await import(
  pathToFileURL(path.join(srcDir, "lib", "mongodb.ts")).href
);
const { createRidePass } = await import(
  pathToFileURL(path.join(srcDir, "lib", "pass.ts")).href
);

try {
  await connectToDatabase();

  const pass = await createRidePass({
    source: "counter",
    items,
    totalPrice: 0,
    status: "Confirmed",
    generateQr: true,
  });

  if (!pass?.qrCode || !pass.qrCode.startsWith("data:image/png;base64,")) {
    throw new Error("Failed to generate QR PNG from createRidePass.");
  }

  const outPath = path.join(repoRoot, "test-pass.png");
  const base64Data = pass.qrCode.slice("data:image/png;base64,".length);
  fs.writeFileSync(outPath, Buffer.from(base64Data, "base64"));

  const summary = items.map((i) => `${i.rideSlug} x${i.total}`).join(", ");
  console.log(`Saved QR image: ${outPath}`);
  console.log(`Pass summary: ${summary}`);
} finally {
  await mongoose.disconnect().catch(() => {});
}
