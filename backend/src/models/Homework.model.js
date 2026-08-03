const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");

// Matches homeworkApi.js: { id, title, description, classId, teacherId, dueDate, submissions: [...] }
// submissionsFor() expects: { studentId, status, submittedAt, fileName, grade, feedback, studentName, rollNo }
const submissionSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "submitted", "graded"], default: "pending" },
    fileName: { type: String, default: "" },
    submittedAt: { type: Date, default: null },
    grade: { type: String, default: null },
    feedback: { type: String, default: "" },
  },
  { _id: false }
);

const homeworkSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    dueDate: { type: String, required: true },
    submissions: [submissionSchema],
  },
  { timestamps: true }
);

homeworkSchema.plugin(idTransformPlugin);

module.exports = mongoose.model("Homework", homeworkSchema);
