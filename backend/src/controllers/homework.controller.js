const Homework = require("../models/Homework");
const HomeworkSubmission = require("../models/HomeworkSubmission");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");

const getHomework = asyncHandler(async (req, res) => {
  const { classId, subject } = req.query;
  const filter = { ...req.tenantFilter };

  if (classId) filter.classId = classId;
  if (subject) filter.subject = subject;

  if (req.user.role === "student" && req.user.classId) {
    filter.classId = req.user.classId;
  } else if (req.user.role === "teacher") {
    filter.teacherId = req.user.id;
  }

  const items = await Homework.find(filter)
    .populate("classId", "name grade section")
    .populate("teacherId", "name email")
    .sort({ dueDate: 1 });

  return success(res, items, "Homework list fetched");
});

const createHomework = asyncHandler(async (req, res) => {
  const { classId, subject, title, description, dueDate, attachmentUrl, campusId } = req.body;
  if (!classId || !subject || !title || !description || !dueDate) {
    throw new ApiError(400, "classId, subject, title, description, and dueDate are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const homework = await Homework.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    classId,
    subject,
    title,
    description,
    dueDate: new Date(dueDate),
    attachmentUrl: attachmentUrl || "",
    teacherId: req.user.id,
  });

  return success(res, homework, "Homework created successfully", 201);
});

const updateHomework = asyncHandler(async (req, res) => {
  const homework = await Homework.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!homework) throw new ApiError(404, "Homework assignment not found");

  const fields = ["subject", "title", "description", "dueDate", "attachmentUrl"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) homework[f] = req.body[f];
  });

  await homework.save();
  return success(res, homework, "Homework updated successfully");
});

const deleteHomework = asyncHandler(async (req, res) => {
  const homework = await Homework.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!homework) throw new ApiError(404, "Homework assignment not found");

  await Homework.deleteOne({ _id: homework._id });
  await HomeworkSubmission.deleteMany({ homeworkId: homework._id });

  return success(res, { id: req.params.id }, "Homework deleted successfully");
});

const submitHomework = asyncHandler(async (req, res) => {
  const { id } = req.params; // homeworkId
  const { submissionText, attachmentUrl } = req.body;

  const homework = await Homework.findById(id);
  if (!homework) throw new ApiError(404, "Homework assignment not found");

  const now = new Date();
  const status = now > homework.dueDate ? "late" : "submitted";

  const filter = { homeworkId: homework._id, studentId: req.user.id };
  const update = {
    schoolId: req.user.schoolId,
    campusId: req.user.campusId,
    submissionText: submissionText || "",
    attachmentUrl: attachmentUrl || "",
    submittedAt: now,
    status,
  };

  const submission = await HomeworkSubmission.findOneAndUpdate(filter, update, { upsert: true, new: true });
  return success(res, submission, "Homework submitted successfully");
});

const getSubmissions = asyncHandler(async (req, res) => {
  const { id } = req.params; // homeworkId
  const filter = { homeworkId: id, ...req.tenantFilter };

  const submissions = await HomeworkSubmission.find(filter)
    .populate("studentId", "name grNumber email")
    .sort({ submittedAt: -1 });

  return success(res, submissions, "Submissions fetched");
});

const gradeSubmission = asyncHandler(async (req, res) => {
  const { submissionId } = req.params;
  const { grade, feedback } = req.body;

  const submission = await HomeworkSubmission.findOne({ _id: submissionId, ...req.tenantFilter });
  if (!submission) throw new ApiError(404, "Homework submission not found");

  submission.grade = grade || "A";
  submission.feedback = feedback || "";
  submission.status = "graded";

  await submission.save();
  return success(res, submission, "Submission graded successfully");
});

module.exports = {
  getHomework,
  createHomework,
  updateHomework,
  deleteHomework,
  submitHomework,
  getSubmissions,
  gradeSubmission,
};
