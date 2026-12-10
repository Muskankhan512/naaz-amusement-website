import mongoose, { Schema } from "mongoose";

const ScanLogSchema = new Schema(
  {
    operatorId: {
      type: Schema.Types.ObjectId,
      ref: "Operator",
      required: true,
      index: true,
    },
    operatorName: { type: String, required: true, trim: true },
    rideSlug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    passId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
      index: true,
    },
    result: {
      type: String,
      enum: ["success", "fail"],
      required: true,
      index: true,
    },
    reason: {
      type: String,
      enum: ["wrong_ride", "no_tickets_left", "invalid", "expired", null],
      default: null,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      immutable: true,
      index: true,
    },
  },
  { versionKey: false }
);

// Append-only safeguard: disallow edits or deletes through Mongoose operations
for (const hook of [
  "updateOne",
  "updateMany",
  "findOneAndUpdate",
  "replaceOne",
  "deleteOne",
  "deleteMany",
  "findOneAndDelete",
  "findOneAndReplace",
] as const) {
  ScanLogSchema.pre(hook, function () {
    throw new Error("ScanLog is append-only and cannot be modified or deleted.");
  });
}

export default mongoose.models.ScanLog ||
  mongoose.model("ScanLog", ScanLogSchema);
