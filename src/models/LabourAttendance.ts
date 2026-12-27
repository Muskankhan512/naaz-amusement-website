import mongoose, { Schema } from "mongoose";

const LabourAttendanceSchema = new Schema(
  {
    workerId: {
      type: Schema.Types.ObjectId,
      ref: "LabourWorker",
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    location: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: ["full", "half", "absent"],
      required: true,
    },
    note: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

// One attendance entry per worker per day to prevent accidental double counting.
LabourAttendanceSchema.index({ workerId: 1, date: 1 }, { unique: true });

export default mongoose.models.LabourAttendance ||
  mongoose.model("LabourAttendance", LabourAttendanceSchema);
