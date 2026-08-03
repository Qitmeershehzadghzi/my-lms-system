const Content = require("../models/Content.model");
const User = require("../models/User.model");
const Class = require("../models/Class.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// contentApi.upload(file) -> expects { title, type, url, classId, uploadedBy }
// Also handles admin-panel createContent (metadata-only add, no file needed).
const uploadContent = asyncHandler(async (req, res) => {
  const { title, type, classId, uploadedByName, sizeKb, approval } = req.body;
  const url = req.file ? req.file.path : req.body.url || "";

  const content = await Content.create({
    schoolId: req.user.schoolId,
    classId,
    title,
    type,
    url,
    uploadedBy: req.user.id,
    uploadedByName: uploadedByName || "",
    sizeKb: Number(sizeKb) || 0,
    approval: approval || "pending",
  });
  return success(res, content, "Content uploaded", 201);
});

const withNames = async (contentList) => {
  const classes = await Class.find({ schoolId: contentList[0]?.schoolId }).select("name");
  const classById = new Map(classes.map((c) => [c._id.toString(), c.name]));
  const users = await User.find({ _id: { $in: contentList.map((c) => c.uploadedBy).filter(Boolean) } }).select("name");
  const userById = new Map(users.map((u) => [u._id.toString(), u.name]));
  return contentList.map((c) => ({
    ...(c.toJSON ? c.toJSON() : c),
    className: classById.get(String(c.classId)) ?? "—",
    uploadedBy: c.uploadedByName || userById.get(String(c.uploadedBy)) || "—",
  }));
};

// contentApi.forClass(classId) — only approved content is visible to students
const forClass = asyncHandler(async (req, res) => {
  const content = await Content.find({ classId: req.params.classId, schoolId: req.user.schoolId, approval: "approved" }).sort({ createdAt: -1 });
  return success(res, content, "Class content fetched");
});

// contentApi.forTeacher(teacherId)
const forTeacher = asyncHandler(async (req, res) => {
  const content = await Content.find({ uploadedBy: req.params.teacherId, schoolId: req.user.schoolId }).sort({ createdAt: -1 });
  return success(res, content, "Teacher content fetched");
});

// admin-panel contentApi.getContent({ classId, type, approval, search })
const getAllContent = asyncHandler(async (req, res) => {
  const { classId, type, approval, search } = req.query;
  const filter = { schoolId: req.user.schoolId };
  if (classId && classId !== "all") filter.classId = classId;
  if (type && type !== "all") filter.type = type;
  if (approval && approval !== "all") filter.approval = approval;
  if (search) filter.title = { $regex: search, $options: "i" };
  const content = await Content.find(filter).sort({ createdAt: -1 });
  return success(res, await withNames(content), "Content fetched");
});

// admin-panel contentApi.updateContent(id, patch)
const updateContent = asyncHandler(async (req, res) => {
  const patch = { ...req.body };
  if (patch.uploadedBy !== undefined && !patch.uploadedByName) {
    // admin form sends `uploadedBy` as a display name string, not a user id
    patch.uploadedByName = patch.uploadedBy;
    delete patch.uploadedBy;
  }
  const content = await Content.findOneAndUpdate({ _id: req.params.id, schoolId: req.user.schoolId }, patch, { new: true });
  if (!content) throw new ApiError(404, "Content not found");
  return success(res, content, "Content updated");
});

// admin-panel contentApi.setApproval(id, approval) — tri-state pending/approved/rejected
const setApproval = asyncHandler(async (req, res) => {
  const approval = req.body.approval || req.body.isApproved;
  const content = await Content.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    { approval: approval === true ? "approved" : approval },
    { new: true }
  );
  if (!content) throw new ApiError(404, "Content not found");
  return success(res, content, "Approval updated");
});

const deleteContent = asyncHandler(async (req, res) => {
  const content = await Content.findOneAndDelete({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!content) throw new ApiError(404, "Content not found");
  return success(res, null, "Content deleted");
});

module.exports = { uploadContent, forClass, forTeacher, getAllContent, updateContent, setApproval, deleteContent };
