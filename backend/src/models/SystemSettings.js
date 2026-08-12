const mongoose = require("mongoose");
const { createSchema } = require("./base");

const systemSettingsSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", default: null, index: true },
  academicYear: { type: String, default: "2026-2027", trim: true },
  currency: { type: String, default: "PKR", trim: true },
  timezone: { type: String, default: "Asia/Karachi", trim: true },
  allowStudentLogin: { type: Boolean, default: true },
  autoAttendance: { type: Boolean, default: false },
  schoolName: { type: String, trim: true, default: "" },
  contactPhone: { type: String, trim: true, default: "" },
  contactEmail: { type: String, trim: true, default: "" },
});

module.exports = mongoose.model("SystemSettings", systemSettingsSchema);
