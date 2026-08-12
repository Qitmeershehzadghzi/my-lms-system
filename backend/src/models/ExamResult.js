const mongoose = require("mongoose");
const { createSchema } = require("./base");

const examResultSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  examId: { type: mongoose.Schema.Types.ObjectId, ref: "Exam", required: true, index: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true, index: true },
  subject: { type: String, required: true, trim: true },
  marksObtained: { type: Number, required: true },
  maxMarks: { type: Number, required: true, default: 100 },
  grade: { type: String, trim: true, default: "A" },
  remarks: { type: String, trim: true, default: "" },
  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
});

examResultSchema.index({ examId: 1, studentId: 1, subject: 1 }, { unique: true });

module.exports = mongoose.model("ExamResult", examResultSchema);
