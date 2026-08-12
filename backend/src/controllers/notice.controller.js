const Notice = require("../models/Notice");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");

const getNotices = asyncHandler(async (req, res) => {
  const userRole = req.user.role;
  const filter = { ...req.tenantFilter, isActive: true };

  // Audience targeting
  if (userRole === "student") {
    filter.targetAudience = { $in: ["all", "students"] };
  } else if (userRole === "teacher") {
    filter.targetAudience = { $in: ["all", "teachers"] };
  } else if (userRole === "parent") {
    filter.targetAudience = { $in: ["all", "parents"] };
  }

  const notices = await Notice.find(filter)
    .populate("publishedBy", "name role")
    .sort({ date: -1 });

  return success(res, notices, "Notices fetched");
});

const createNotice = asyncHandler(async (req, res) => {
  const { title, content, targetAudience, priority, campusId } = req.body;
  if (!title || !content) {
    throw new ApiError(400, "title and content are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const notice = await Notice.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    title,
    content,
    targetAudience: targetAudience || "all",
    priority: priority || "medium",
    publishedBy: req.user.id,
  });

  return success(res, notice, "Notice published successfully", 201);
});

const updateNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!notice) throw new ApiError(404, "Notice not found");

  const fields = ["title", "content", "targetAudience", "priority", "isActive"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) notice[f] = req.body[f];
  });

  await notice.save();
  return success(res, notice, "Notice updated successfully");
});

const deleteNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!notice) throw new ApiError(404, "Notice not found");

  await Notice.deleteOne({ _id: notice._id });
  return success(res, { id: req.params.id }, "Notice deleted successfully");
});

module.exports = {
  getNotices,
  createNotice,
  updateNotice,
  deleteNotice,
};
