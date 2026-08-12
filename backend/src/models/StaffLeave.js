const mongoose = require("mongoose");
const { createSchema } = require("./base");

const staffLeaveSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  leaveType: { type: String, enum: ["Casual Leave", "Medical Leave", "Earned Leave", "Unpaid Leave"], required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  reason: { type: String, required: true, trim: true },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  rejectionReason: { type: String, trim: true, default: "" },
});

module.exports = mongoose.model("StaffLeave", staffLeaveSchema);
