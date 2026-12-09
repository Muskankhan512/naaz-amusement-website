import mongoose from "mongoose";
import { INQUIRY_STATUSES, type InquiryStatus } from "@/lib/inquiry-status";

export { INQUIRY_STATUSES, type InquiryStatus };

const InquirySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    eventCity: { type: String, required: true, trim: true },
    eventDate: { type: String, required: true, trim: true },
    packageId: { type: String, required: true, trim: true },
    packageName: { type: String, required: true, trim: true },
    notes: { type: String, default: "" },
    adminNotes: { type: String, default: "" },
    source: { type: String, default: "homepage" },
    status: {
      type: String,
      // Keep "Closed" in enum for backward compatibility with legacy documents
      enum: ["New", "Pending", "Contacted", "Completed", "Closed"],
      default: "New",
    },
  },
  { timestamps: true }
);

export default mongoose.models.Inquiry ||
  mongoose.model("Inquiry", InquirySchema);
