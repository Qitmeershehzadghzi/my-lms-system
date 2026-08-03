const LessonPlan = require("../models/LessonPlan.model");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// lessonPlanApi.forTeacher(teacherId)
const forTeacher = asyncHandler(async (req, res) => {
  const plans = await LessonPlan.find({ teacherId: req.params.teacherId, schoolId: req.user.schoolId }).sort({ weekOf: -1 });
  return success(res, plans, "Lesson plans fetched");
});

// lessonPlanApi.create(plan)
const createPlan = asyncHandler(async (req, res) => {
  const plan = await LessonPlan.create({ ...req.body, teacherId: req.user.id, schoolId: req.user.schoolId });
  return success(res, plan, "Lesson plan created", 201);
});

module.exports = { forTeacher, createPlan };
