const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");

// Matches settingsApi.js: { id, name, startDate, endDate, current }
const academicYearSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    name: { type: String, required: true, trim: true }, // e.g. "2026-2027"
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    current: { type: Boolean, default: false },
  },
  { timestamps: true }
);
academicYearSchema.plugin(idTransformPlugin);

// Matches staffApi.js leave: { id, staffId, type, startDate, endDate, reason, status, appliedAt }
const leaveSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    staffId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, trim: true }, // e.g. "sick", "casual", "annual"
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    reason: { type: String, trim: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  },
  { timestamps: true }
);
leaveSchema.virtual("appliedAt").get(function () {
  return this.createdAt;
});
leaveSchema.plugin(idTransformPlugin);

module.exports = {
  AcademicYear: mongoose.model("AcademicYear", academicYearSchema),
  Leave: mongoose.model("Leave", leaveSchema),
};
