const mongoose = require("mongoose");
const { createSchema } = require("./base");

const homeworkSubmissionSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  homeworkId: { type: mongoose.Schema.Types.ObjectId, ref: "Homework", required: true, index: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  submissionText: { type: String, trim: true, default: "" },
  attachmentUrl: { type: String, trim: true, default: "" },
  submittedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ["submitted", "graded", "late"], default: "submitted" },
  grade: { type: String, trim: true, default: "" },
  feedback: { type: String, trim: true, default: "" },
});

homeworkSubmissionSchema.index({ homeworkId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model("HomeworkSubmission", homeworkSubmissionSchema);
