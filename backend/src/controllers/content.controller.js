const Content = require("../models/Content.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// contentApi.upload(file) -> expects { title, type, url, classId, uploadedBy }
const uploadContent = asyncHandler(async (req, res) => {
  const { title, type, classId } = req.body;
  const url = req.file ? req.file.path : req.body.url; // Cloudinary URL if multer used, else direct url
  if (!url) throw new ApiError(400, "File or url is required");

  const content = await Content.create({
    schoolId: req.user.schoolId,
    classId,
    title,
    type,
    url,
    uploadedBy: req.user.id,
  });
  return success(res, content, "Content uploaded", 201);
});

// contentApi.forClass(classId)
const forClass = asyncHandler(async (req, res) => {
  const content = await Content.find({ classId: req.params.classId, schoolId: req.user.schoolId, isApproved: true }).sort({ createdAt: -1 });
  return success(res, content, "Class content fetched");
});

// contentApi.forTeacher(teacherId)
const forTeacher = asyncHandler(async (req, res) => {
  const content = await Content.find({ uploadedBy: req.params.teacherId, schoolId: req.user.schoolId }).sort({ createdAt: -1 });
  return success(res, content, "Teacher content fetched");
});

// admin-panel — all content, with approval workflow
const getAllContent = asyncHandler(async (req, res) => {
  const { classId, type } = req.query;
  const filter = { schoolId: req.user.schoolId };
  if (classId) filter.classId = classId;
  if (type) filter.type = type;
  const content = await Content.find(filter).populate("uploadedBy", "name").sort({ createdAt: -1 });
  return success(res, content, "Content fetched");
});

// admin-panel contentApi.setApproval(id, approval)
const setApproval = asyncHandler(async (req, res) => {
  const content = await Content.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    { isApproved: req.body.approval },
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

module.exports = { uploadContent, forClass, forTeacher, getAllContent, setApproval, deleteContent };
