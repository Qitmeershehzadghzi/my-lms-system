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

/**
 * PUT /api/content/:id
 * Updates a content item's editable fields (title, description, fileUrl,
 * fileType, targetRole, classId, subject).
 */
const updateContent = asyncHandler(async (req, res) => {
  const item = await Content.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!item) throw new ApiError(404, "Content not found");

  const allowed = ["title", "description", "fileUrl", "fileType", "targetRole", "classId", "subject"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) item[key] = req.body[key];
  }

  await item.save();
  return success(res, item, "Content updated successfully");
});

/**
 * PUT /api/content/:id/approval  { approval: "pending" | "approved" | "rejected" }
 * Admin/principal review gate for teacher-uploaded content.
 */
const setContentApproval = asyncHandler(async (req, res) => {
  const { approval } = req.body;
  if (!["pending", "approved", "rejected"].includes(approval)) {
    throw new ApiError(400, "approval must be one of: pending, approved, rejected");
  }

  const item = await Content.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!item) throw new ApiError(404, "Content not found");

  item.approval = approval;
  await item.save();
  return success(res, item, `Content ${approval}`);
});

module.exports = {
  getContent,
  createContent,
  updateContent,
  setContentApproval,
  deleteContent,
};
