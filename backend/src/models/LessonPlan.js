const mongoose = require("mongoose");
const { createSchema } = require("./base");

const lessonPlanSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
  subject: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  weekNumber: { type: Number, required: true, default: 1 },
  fileUrl: { type: String, trim: true, default: "" },
});

module.exports = mongoose.model("LessonPlan", lessonPlanSchema);
