const Content = require("../models/Content");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");

const getContent = asyncHandler(async (req, res) => {
  const { classId, subject, targetRole } = req.query;
  const filter = { ...req.tenantFilter };

  if (classId) filter.classId = classId;
  if (subject) filter.subject = subject;
  if (targetRole) filter.targetRole = { $in: ["all", targetRole] };

  const items = await Content.find(filter)
    .populate("classId", "name grade section")
    .populate("uploadedBy", "name role")
    .sort({ createdAt: -1 });

  return success(res, items, "Learning material content fetched");
});

const createContent = asyncHandler(async (req, res) => {
  const { title, description, fileUrl, fileType, targetRole, classId, subject, campusId } = req.body;
  if (!title || !fileUrl) {
    throw new ApiError(400, "title and fileUrl are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const item = await Content.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    title,
    description: description || "",
    fileUrl,
    fileType: fileType || "pdf",
    targetRole: targetRole || "all",
    classId: classId || null,
    subject: subject || "",
    uploadedBy: req.user.id,
  });

  return success(res, item, "Content uploaded successfully", 201);
});

const deleteContent = asyncHandler(async (req, res) => {
  const item = await Content.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!item) throw new ApiError(404, "Content not found");

  await Content.deleteOne({ _id: item._id });
  return success(res, { id: req.params.id }, "Content deleted successfully");
});

module.exports = {
  getContent,
  createContent,
  deleteContent,
};
