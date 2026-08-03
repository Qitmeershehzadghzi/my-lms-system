const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");

// Matches lessonPlanApi.js: { id, teacherId, classId, weekOf, topic, objectives, activities }
const lessonPlanSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    weekOf: { type: String, required: true },
    topic: { type: String, required: true, trim: true },
    objectives: { type: String, trim: true },
    activities: { type: String, trim: true },
  },
  { timestamps: true }
);

lessonPlanSchema.plugin(idTransformPlugin);

module.exports = mongoose.model("LessonPlan", lessonPlanSchema);
