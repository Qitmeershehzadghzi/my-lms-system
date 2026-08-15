const User = require("../models/User.model");
const WeakTopicReport = require("../models/WeakTopicReport");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");
const weakTopicService = require("../services/weakTopic.service");

/**
 * WEAK-TOPIC CONTROLLER — AI Weak-Topic Report endpoints.
 *
 *  - Students view their own latest report.
 *  - Parents view the latest report of any of their linked children.
 *  - Staff (teacher/principal/admin/superadmin) view any student's report,
 *    generate new reports, optionally notify the parent, and see a whole-class
 *    weakness overview.
 */

const getMyReport = asyncHandler(async (req, res) => {
  const report = await WeakTopicReport.findOne({ studentId: req.user.id, ...req.tenantFilter })
    .sort({ createdAt: -1 })
    .populate("studentId", "name grNumber classId");
  return success(res, report, report ? "Weak-topic report fetched" : "No report generated yet");
});

const getChildReport = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const parent = await User.findById(req.user.id);
  const allowed = (parent?.childrenIds || []).some((id) => id.toString() === studentId);
  if (!allowed) {
    throw new ApiError(403, "You can only view reports of your linked children");
  }

  const report = await WeakTopicReport.findOne({ studentId, ...req.tenantFilter })
    .sort({ createdAt: -1 })
    .populate("studentId", "name grNumber classId");
  return success(res, report, report ? "Child weak-topic report fetched" : "No report generated yet");
});

const getStudentReport = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const student = await User.findOne({ _id: studentId, role: "student", ...req.tenantFilter });
  if (!student) throw new ApiError(404, "Student not found");

  const report = await WeakTopicReport.findOne({ studentId, ...req.tenantFilter })
    .sort({ createdAt: -1 })
    .populate("studentId", "name grNumber classId");
  return success(res, report, report ? "Weak-topic report fetched" : "No report generated yet");
});

const generateReport = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const { examIds, notify } = req.body;

  const student = await User.findOne({ _id: studentId, role: "student", ...req.tenantFilter });
  if (!student) throw new ApiError(404, "Student not found");

  const { schoolId, campusId } = resolveTenantTarget(req);

  const { report, student: studentDoc } = await weakTopicService.generateReport({
    studentId,
    examIds: Array.isArray(examIds) ? examIds : [],
    generatedBy: req.user.id,
    schoolId,
    campusId,
  });

  let notifications = [];
  if (notify) {
    notifications = await weakTopicService.notifyParent(report, studentDoc);
  }

  return success(res, { report, notifications }, "Weak-topic report generated", 201);
});

const getClassOverview = asyncHandler(async (req, res) => {
  const { classId } = req.params;
  const overview = await weakTopicService.analyzeClass(classId, req.tenantFilter);
  if (!overview) throw new ApiError(404, "Class not found");
  return success(res, overview, "Class weak-topic overview fetched");
});

module.exports = {
  getMyReport,
  getChildReport,
  getStudentReport,
  generateReport,
  getClassOverview,
};
