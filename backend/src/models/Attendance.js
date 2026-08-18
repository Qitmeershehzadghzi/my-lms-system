const mongoose = require("mongoose");
const { createSchema } = require("./base");

const attendanceSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  userRole: { type: String, required: true, enum: ["student", "teacher", "principal", "admin", "staff"], trim: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", default: null, index: true },
  date: { type: Date, required: true, index: true },
  status: { type: String, required: true, enum: ["present", "absent", "late", "leave"], default: "present" },
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  qrCode: { type: String, trim: true, default: "" },
  checkInTime: { type: String, trim: true, default: "" },
  remarks: { type: String, trim: true, default: "" },
  // Biometric / device source tracking (additive — manual & QR flows unaffected)
  source: {
    type: String,
    enum: ["manual", "qr", "biometric", "import"],
    default: "manual",
    index: true,
  },
  deviceId: { type: String, trim: true, default: "", index: true },
  biometricId: { type: String, trim: true, default: "" },
});

attendanceSchema.index({ schoolId: 1, campusId: 1, userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", attendanceSchema);
