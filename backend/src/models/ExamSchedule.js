const mongoose = require("mongoose");
const { createSchema } = require("./base");

const examScheduleSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  examId: { type: mongoose.Schema.Types.ObjectId, ref: "Exam", required: true, index: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true, index: true },
  subject: { type: String, required: true, trim: true },
  date: { type: Date, required: true },
  startTime: { type: String, required: true, trim: true },
  endTime: { type: String, required: true, trim: true },
  room: { type: String, trim: true, default: "" },
  maxMarks: { type: Number, required: true, default: 100 },
});

examScheduleSchema.index({ examId: 1, classId: 1, subject: 1 }, { unique: true });

module.exports = mongoose.model("ExamSchedule", examScheduleSchema);
