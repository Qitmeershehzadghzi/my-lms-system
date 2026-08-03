const Notice = require("../models/Notice.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// admin-panel sends audience: "all" — normalize to canonical "school"
const normalizeAudience = (audience) => (audience === "all" ? "school" : audience);

// noticeApi.all()
const getAllNotices = asyncHandler(async (req, res) => {
  const notices = await Notice.find({ schoolId: req.user.schoolId }).sort({ pinned: -1, createdAt: -1 });
  return success(res, notices, "Notices fetched");
});

// noticeApi.forClass(classId) — returns class-specific + school-wide notices
const forClass = asyncHandler(async (req, res) => {
  const notices = await Notice.find({
    schoolId: req.user.schoolId,
    $or: [{ audience: "school" }, { classId: req.params.classId }],
  }).sort({ pinned: -1, createdAt: -1 });
  return success(res, notices, "Notices fetched");
});

// noticeApi.post(notice)
const postNotice = asyncHandler(async (req, res) => {
  const { title, body, audience, classId, pinned } = req.body;
  const notice = await Notice.create({
    schoolId: req.user.schoolId,
    title,
    body,
    audience: normalizeAudience(audience) || "school",
    classId: audience === "class" ? classId : null,
    pinned: !!pinned,
    postedBy: req.user.id,
  });
  return success(res, notice, "Notice posted", 201);
});

const deleteNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findOneAndDelete({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!notice) throw new ApiError(404, "Notice not found");
  return success(res, null, "Notice deleted");
});

module.exports = { getAllNotices, forClass, postNotice, deleteNotice };
