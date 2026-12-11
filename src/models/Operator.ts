import mongoose, { Schema } from "mongoose";

const OperatorSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    nameLower: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    rideSlug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    pinHash: { type: String, required: true },
    isWeakPin: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export default mongoose.models.Operator ||
  mongoose.model("Operator", OperatorSchema);
