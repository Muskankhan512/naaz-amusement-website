import mongoose from "mongoose";


interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

// Global is used here to maintain a cached connection across hot-reloads
// in development. This prevents connections growing exponentially
// during API Route usage.
type GlobalWithMongoose = typeof globalThis & {
  mongoose?: MongooseCache;
};

let cached: MongooseCache = (global as GlobalWithMongoose).mongoose as MongooseCache;

if (!cached) {
  cached = { conn: null, promise: null };
  (global as GlobalWithMongoose).mongoose = cached;
}

export function extractDatabaseNameFromUri(uri: string): string {
  try {
    const parsed = new URL(uri);
    const dbName = parsed.pathname.replace(/^\/+/, "").split("/")[0]?.trim() || "";
    return decodeURIComponent(dbName);
  } catch {
    const match = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?/#]+)/i);
    return match ? match[1].trim() : "";
  }
}

export async function connectToDatabase() {
  const MONGODB_URI = process.env.MONGODB_URI;

  if (!MONGODB_URI) {
    throw new Error(
      "Please define the MONGODB_URI environment variable inside .env.local"
    );
  }

  if (process.env.VERCEL_ENV === "preview") {
    const dbName = extractDatabaseNameFromUri(MONGODB_URI);
    if (!dbName || !dbName.endsWith("_staging")) {
      const msg = `[mongodb] Refusing to connect in VERCEL_ENV=preview: database name "${
        dbName || "(none)"
      }" must end with "_staging".`;
      console.error(msg);
      throw new Error(msg);
    }
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongooseInstance) => {
      return mongooseInstance;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}
