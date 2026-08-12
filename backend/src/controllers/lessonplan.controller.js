const LessonPlan = require("../models/LessonPlan");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");

const getLessonPlans = asyncHandler(async (req, res) => {
  const { classId, subject, teacherId } = req.query;
  const filter = { ...req.tenantFilter };

  if (classId) filter.classId = classId;
  if (subject) filter.subject = subject;
  if (teacherId) filter.teacherId = teacherId;

  if (req.user.role === "teacher") {
    filter.teacherId = req.user.id;
  }

  const plans = await LessonPlan.find(filter)
    .populate("classId", "name grade section")
    .populate("teacherId", "name email")
    .sort({ weekNumber: 1 });

  return success(res, plans, "Lesson plans fetched");
});

const createLessonPlan = asyncHandler(async (req, res) => {
  const { classId, subject, title, description, weekNumber, fileUrl, campusId } = req.body;
  if (!classId || !subject || !title || !description) {
    throw new ApiError(400, "classId, subject, title, and description are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const plan = await LessonPlan.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    teacherId: req.user.id,
    classId,
    subject,
    title,
    description,
    weekNumber: Number(weekNumber) || 1,
    fileUrl: fileUrl || "",
  });

  return success(res, plan, "Lesson plan created successfully", 201);
});

const deleteLessonPlan = asyncHandler(async (req, res) => {
  const plan = await LessonPlan.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!plan) throw new ApiError(404, "Lesson plan not found");

  await LessonPlan.deleteOne({ _id: plan._id });
  return success(res, { id: req.params.id }, "Lesson plan deleted successfully");
});

module.exports = {
  getLessonPlans,
  createLessonPlan,
  deleteLessonPlan,
};
