import mongoose, { Schema } from "mongoose";

const RevokedTokenSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: true }
);

export default mongoose.models.RevokedToken ||
  mongoose.model("RevokedToken", RevokedTokenSchema);
