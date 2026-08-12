const mongoose = require("mongoose");
const { createSchema } = require("./base");

const staffAttendanceSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  date: { type: Date, required: true, index: true },
  status: { type: String, enum: ["present", "absent", "late", "leave"], default: "present" },
  checkIn: { type: String, trim: true, default: "" },
  checkOut: { type: String, trim: true, default: "" },
  remarks: { type: String, trim: true, default: "" },
});

staffAttendanceSchema.index({ schoolId: 1, campusId: 1, staffId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("StaffAttendance", staffAttendanceSchema);
