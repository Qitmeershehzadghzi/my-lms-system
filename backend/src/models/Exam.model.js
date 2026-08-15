const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");
const Exam = require("./Exam");

// `Result` is NOT registered anywhere else, so it may live here. `Exam` MUST
// come from ./Exam — registering it twice crashes the process.

// Matches examApi.js result rows: { id, examId, studentId, classId, subject, teacherId, marks, maxMarks }
// examName/examTerm/percentage/grade are computed at response time (see result.service.js)
const resultSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    examId: { type: mongoose.Schema.Types.ObjectId, ref: "Exam", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    subject: { type: String, required: true, trim: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    marks: { type: Number, required: true },
    maxMarks: { type: Number, required: true },
  },
  { timestamps: true }
);
resultSchema.index({ examId: 1, studentId: 1, subject: 1 }, { unique: true });
resultSchema.plugin(idTransformPlugin);

module.exports = {
  Exam,
  Result: mongoose.model("Result", resultSchema),
};
