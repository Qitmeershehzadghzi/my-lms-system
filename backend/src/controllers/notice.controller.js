const Notice = require("../models/Notice.model");
const Class = require("../models/Class.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// admin-panel sends audience: "all" — normalize to canonical "school"
const normalizeAudience = (audience) => (audience === "all" ? "school" : audience);

// Adds the admin-panel `audienceLabel` column (class name or "All school")
const decorateNotices = async (notices, schoolId) => {
  const classIds = notices.map((n) => n.classId).filter(Boolean);
  const classes = classIds.length ? await Class.find({ _id: { $in: classIds }, schoolId }).select("name") : [];
  const classById = new Map(classes.map((c) => [c._id.toString(), c.name]));
  return notices.map((n) => ({
    ...(n.toJSON ? n.toJSON() : n),
    audienceLabel: n.audience === "school" ? "All school" : classById.get(String(n.classId)) ?? "All school",
  }));
};

// noticeApi.all() / admin-panel noticeApi.getNotices({ category })
const getAllNotices = asyncHandler(async (req, res) => {
  const { category, audience } = req.query;
  const filter = { schoolId: req.user.schoolId };
  if (category && category !== "all") filter.category = category;
  if (audience && audience !== "all") filter.audience = normalizeAudience(audience);
  const notices = await Notice.find(filter).sort({ pinned: -1, createdAt: -1 });
  return success(res, await decorateNotices(notices, req.user.schoolId), "Notices fetched");
});

// noticeApi.forClass(classId) — returns class-specific + school-wide notices
const forClass = asyncHandler(async (req, res) => {
  const notices = await Notice.find({
    schoolId: req.user.schoolId,
    $or: [{ audience: "school" }, { classId: req.params.classId }],
  }).sort({ pinned: -1, createdAt: -1 });
  return success(res, await decorateNotices(notices, req.user.schoolId), "Notices fetched");
});

// noticeApi.post(notice)
const postNotice = asyncHandler(async (req, res) => {
  const { title, body, audience, classId, pinned, category, author } = req.body;
  const normalizedAudience = normalizeAudience(audience);
  const notice = await Notice.create({
    schoolId: req.user.schoolId,
    title,
    body,
    audience: normalizedAudience || "school",
    classId: normalizedAudience === "class" ? classId : null,
    pinned: !!pinned,
    postedBy: req.user.id,
    category: category || "general",
    author: author || "School Office",
  });
  return success(res, notice, "Notice posted", 201);
});

// noticeApi.updateNotice(id, patch) — edit + pin/unpin toggle
const updateNotice = asyncHandler(async (req, res) => {
  const patch = { ...req.body };
  if (patch.audience !== undefined) {
    const normalizedAudience = normalizeAudience(patch.audience);
    patch.audience = normalizedAudience || "school";
    patch.classId = normalizedAudience === "class" ? patch.classId : null;
  }
  const notice = await Notice.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    patch,
    { new: true }
  );
  if (!notice) throw new ApiError(404, "Notice not found");
  return success(res, notice, "Notice updated");
});

const deleteNotice = asyncHandler(async (req, res) => {
  const notice = await Notice.findOneAndDelete({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!notice) throw new ApiError(404, "Notice not found");
  return success(res, null, "Notice deleted");
});

module.exports = { getAllNotices, forClass, postNotice, updateNotice, deleteNotice };
