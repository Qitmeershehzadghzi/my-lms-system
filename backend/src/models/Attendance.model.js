const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");

// CONTRACT NOTE (from the audit):
// - frontend/ expects: { id, userId, classId, date, time, status }
// - admin-panel/ expects: { id, personId, personType, classId, date, time, status }
// We store the canonical fields as personId + personType (more flexible — covers
// students, teachers, AND staff), and expose `userId` as a virtual alias so the
// frontend's existing mock contract keeps working without any frontend code changes.
const attendanceSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    personId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    personType: { type: String, enum: ["student", "teacher", "staff"], required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", default: null },
    date: { type: String, required: true }, // stored as YYYY-MM-DD for easy uniqueness + filtering
    time: { type: String, default: () => new Date().toTimeString().slice(0, 5) },
    status: { type: String, enum: ["present", "absent", "late"], default: "present" },
    scannedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    method: { type: String, enum: ["qr", "manual"], default: "qr" },
  },
  { timestamps: true }
);

// One attendance record per person per day
attendanceSchema.index({ personId: 1, date: 1 }, { unique: true });

// Alias field so frontend/'s `userId` contract keeps working unchanged
attendanceSchema.virtual("userId").get(function () {
  return this.personId;
});

attendanceSchema.plugin(idTransformPlugin);

module.exports = mongoose.model("Attendance", attendanceSchema);
