import mongoose, { Schema } from "mongoose";

export const LABOUR_ID_TYPES = [
  "",
  "aadhaar",
  "pan",
  "voter",
  "driving_license",
  "other",
] as const;

const LabourWorkerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: "", trim: true },
    role: { type: String, default: "", trim: true },
    payType: {
      type: String,
      enum: ["daily", "monthly"],
      required: true,
      default: "daily",
    },
    ratePaise: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true, index: true },
    idType: {
      type: String,
      enum: LABOUR_ID_TYPES,
      default: "",
    },
    // Strictly last 4 digits only — full ID numbers and ID photos are never stored.
    idLast4: {
      type: String,
      default: "",
      validate: {
        validator: (val: string) => val === "" || /^\d{4}$/.test(val),
        message: "Only the last 4 digits are allowed for ID verification.",
      },
    },
    idVerifiedBy: { type: String, default: "", trim: true },
    idVerifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.LabourWorker ||
  mongoose.model("LabourWorker", LabourWorkerSchema);
