import mongoose, { Schema } from "mongoose";

const LoginAttemptSchema = new Schema(
  {
    keyHash: { type: String, required: true, unique: true, index: true },
    count: { type: Number, required: true, default: 0 },
    windowStart: { type: Date, required: true, default: Date.now },
    lockedUntil: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false }
);

// TTL index: MongoDB automatically purges expired lockout/counter records
LoginAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.LoginAttempt ||
  mongoose.model("LoginAttempt", LoginAttemptSchema);
