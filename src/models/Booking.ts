import mongoose, { Schema } from "mongoose";

const BookingSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    date: { type: Date, required: true },
    locationId: { type: String, required: false }, // ID of the Mela/Location
    tickets: {
      type: [
        {
          rideSlug: { type: String, required: true },
          quantity: { type: Number, required: true },
          pricePaise: { type: Number, required: true },
        }
      ],
      default: []
    },
    // Legacy B2B fields (kept optional for backward compatibility)
    eventType: { type: String, required: false },
    guests: { type: Number, required: false },
    selectedRides: { type: [String], default: [] },
    distanceSlab: { 
      type: String, 
      enum: ["inside", "medium", "far"], 
      required: false 
    },
    totalPrice: { type: Number, required: true },
    status: { 
      type: String, 
      enum: ["Pending", "Confirmed", "Scanned", "Expired", "Void"], 
      default: "Pending" 
    },
    // Multi-ride QR Pass fields (Phase 1 Ride Scanner)
    passToken: { type: String, unique: true, sparse: true, index: true },
    source: { type: String, enum: ["online", "counter"], default: "online" },
    items: {
      type: [
        {
          rideSlug: { type: String, required: true, trim: true, lowercase: true },
          total: { type: Number, required: true, min: 1 },
          used: { type: Number, required: true, default: 0, min: 0 },
        },
      ],
      default: [],
    },
    expiresAt: { type: Date, default: null },
    userName: { type: String, required: true },
    userEmail: { type: String, required: true },
    userPhone: { type: String, required: true },
    // Razorpay payment tracking
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },
    // QR code as base64 data URL
    qrCode: { type: String, default: null },
  },
  { timestamps: true }
);

export default mongoose.models.Booking || mongoose.model("Booking", BookingSchema);
