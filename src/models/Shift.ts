import mongoose, { Schema } from "mongoose";

const CashCollectionSchema = new Schema(
  {
    amountPaise: { type: Number, required: true, min: 1 },
    note: { type: String, default: "" },
    collectedAt: { type: Date, default: Date.now },
    collectedBy: { type: String, default: "Admin" },
  },
  { _id: true }
);

const ShiftSchema = new Schema(
  {
    counterStaffId: {
      type: Schema.Types.ObjectId,
      ref: "CounterStaff",
      required: true,
      index: true,
    },
    counterStaffName: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open",
      index: true,
    },
    startedAt: { type: Date, default: Date.now, immutable: true, index: true },
    closedAt: { type: Date, default: null },
    expectedCashPaise: { type: Number, default: 0 },
    countedCashPaise: { type: Number, default: null },
    cashDifferencePaise: { type: Number, default: null },
    collections: { type: [CashCollectionSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.Shift || mongoose.model("Shift", ShiftSchema);
