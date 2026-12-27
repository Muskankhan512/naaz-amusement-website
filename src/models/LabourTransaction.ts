import mongoose, { Schema } from "mongoose";

const LabourTransactionSchema = new Schema(
  {
    workerId: {
      type: Schema.Types.ObjectId,
      ref: "LabourWorker",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["advance", "payment"],
      required: true,
    },
    amountPaise: { type: Number, required: true, min: 1 },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    location: { type: String, default: "", trim: true },
    mode: {
      type: String,
      enum: ["cash", "upi", "bank"],
      default: "cash",
    },
    note: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

export default mongoose.models.LabourTransaction ||
  mongoose.model("LabourTransaction", LabourTransactionSchema);
