import mongoose, { Schema } from "mongoose";

const PendingUpiOrderSchema = new Schema(
  {
    razorpayOrderId: { type: String, required: true, unique: true, index: true },
    counterStaffId: {
      type: Schema.Types.ObjectId,
      ref: "CounterStaff",
      required: true,
      index: true,
    },
    counterStaffName: { type: String, required: true },
    shiftId: {
      type: Schema.Types.ObjectId,
      ref: "Shift",
      required: true,
      index: true,
    },
    items: {
      type: [
        {
          rideSlug: { type: String, required: true },
          rideName: { type: String, required: true },
          quantity: { type: Number, required: true, min: 1 },
          unitPricePaise: { type: Number, required: true, min: 0 },
          lineTotalPaise: { type: Number, required: true, min: 0 },
        },
      ],
      required: true,
    },
    totalPaise: { type: Number, required: true, min: 100 },
    customerPhone: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
      index: true,
    },
    razorpayPaymentId: { type: String, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.PendingUpiOrder ||
  mongoose.model("PendingUpiOrder", PendingUpiOrderSchema);
