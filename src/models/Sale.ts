import mongoose, { Schema } from "mongoose";

const SaleItemSchema = new Schema(
  {
    rideSlug: { type: String, required: true, trim: true, lowercase: true },
    rideName: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPricePaise: { type: Number, required: true, min: 0 },
    lineTotalPaise: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const SaleSchema = new Schema(
  {
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    passToken: { type: String, required: true, index: true },
    items: { type: [SaleItemSchema], required: true },
    totalPaise: { type: Number, required: true, min: 0 },
    paymentMode: {
      type: String,
      enum: ["cash", "upi", "free"],
      required: true,
      index: true,
    },
    source: {
      type: String,
      enum: ["counter", "admin"],
      default: "counter",
      index: true,
    },
    counterStaffId: {
      type: Schema.Types.ObjectId,
      ref: "CounterStaff",
      default: null,
      index: true,
    },
    counterStaffName: { type: String, default: "" },
    shiftId: {
      type: Schema.Types.ObjectId,
      ref: "Shift",
      default: null,
      index: true,
    },
    razorpayOrderId: { type: String, default: null, index: true, sparse: true },
    razorpayPaymentId: { type: String, default: null },
    customerPhone: { type: String, default: "" },
    note: { type: String, default: "" },
    status: {
      type: String,
      enum: ["completed", "cancelled"],
      default: "completed",
      index: true,
    },
    cancelReason: { type: String, default: null },
    cancelledAt: { type: Date, default: null },
    cancelledBy: { type: String, default: null },
    createdAt: { type: Date, default: Date.now, immutable: true, index: true },
  },
  { versionKey: false }
);

// Append-only protection: never allow deleting sales
for (const hook of ["deleteOne", "deleteMany", "findOneAndDelete"] as const) {
  SaleSchema.pre(hook, function () {
    throw new Error("Sale records are append-only and cannot be deleted.");
  });
}

export default mongoose.models.Sale || mongoose.model("Sale", SaleSchema);
