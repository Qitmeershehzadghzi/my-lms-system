const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * PromotionLog — one row per student per academic-year transition. Acts as:
 * 1. A historical archive of the promotion (source → destination, type,
 *    result, and how many result/attendance rows were preserved).
 * 2. A duplicate-prevention guard: the unique index on
 *    (schoolId, academicYear, studentId) makes a second bulk promotion of the
 *    same student for the same year fail at the database level.
 *
 * Historical ExamResult / Attendance documents are NEVER deleted or mutated —
 * they keep referencing their original examId/classId, which is the actual
 * archive. The log only records the transition metadata.
 */
const promotionLogSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },

  academicYear: { type: String, required: true, trim: true },
  promotionType: {
    type: String,
    enum: ["promoted", "repeater"],
    required: true,
  },

  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  studentName: { type: String, trim: true, default: "" },

  sourceClassId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
  sourceSection: { type: String, trim: true, default: "" },
  destinationClassId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", default: null },
  destinationSection: { type: String, trim: true, default: "" },

  // Snapshot of preserved history at the time of the transition
  archivedResults: { type: Number, default: 0 },
  archivedAttendance: { type: Number, default: 0 },
  feeClear: { type: Boolean, default: true },

  status: {
    type: String,
    enum: ["promoted", "repeater", "failed"],
    default: "promoted",
  },
  reason: { type: String, trim: true, default: "" },

  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
});

// Duplicate-promotion guard (Module 2 safety) + tenant-scoped lookups.
promotionLogSchema.index({ schoolId: 1, academicYear: 1, studentId: 1 }, { unique: true });
promotionLogSchema.index({ schoolId: 1, academicYear: 1, status: 1 });

module.exports = mongoose.model("PromotionLog", promotionLogSchema);
