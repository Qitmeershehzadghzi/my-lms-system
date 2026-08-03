const Class = require("../models/Class.model");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

const createClass = asyncHandler(async (req, res) => {
  const { name, section, room, teacherId, teacherIds } = req.body;
  const newClass = await Class.create({
    name,
    section,
    room,
    teacherId: teacherId || (teacherIds && teacherIds[0]) || null,
    teacherIds: teacherIds || [],
    schoolId: req.user.schoolId,
  });
  return success(res, newClass, "Class created", 201);
});

// classApi.listClasses()
const getClasses = asyncHandler(async (req, res) => {
  const filter = { schoolId: req.user.schoolId };
  if (req.user.role === "teacher") filter.teacherIds = req.user.id;
  const classes = await Class.find(filter).sort({ createdAt: -1 });
  return success(res, classes, "Classes fetched");
});

const getClassById = asyncHandler(async (req, res) => {
  const cls = await Class.findOne({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!cls) throw new ApiError(404, "Class not found");
  return success(res, cls, "Class fetched");
});

// classApi.classesForTeacher(teacherId)
const classesForTeacher = asyncHandler(async (req, res) => {
  const classes = await Class.find({ schoolId: req.user.schoolId, teacherIds: req.params.teacherId });
  return success(res, classes, "Classes for teacher fetched");
});

// classApi.teacherFor(classId)
const teacherForClass = asyncHandler(async (req, res) => {
  const cls = await Class.findOne({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!cls || !cls.teacherId) throw new ApiError(404, "Teacher not found for this class");
  const teacher = await User.findById(cls.teacherId);
  return success(res, teacher, "Teacher fetched");
});

// admin-panel classApi.getRoster(classId)
const getRoster = asyncHandler(async (req, res) => {
  const students = await User.find({ schoolId: req.user.schoolId, classId: req.params.id, role: "student" });
  return success(res, students, "Class roster fetched");
});

const updateClass = asyncHandler(async (req, res) => {
  const cls = await Class.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    req.body,
    { new: true }
  );
  if (!cls) throw new ApiError(404, "Class not found");
  return success(res, cls, "Class updated");
});

const deleteClass = asyncHandler(async (req, res) => {
  const cls = await Class.findOneAndDelete({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!cls) throw new ApiError(404, "Class not found");
  return success(res, null, "Class deleted");
});

module.exports = {
  createClass,
  getClasses,
  getClassById,
  classesForTeacher,
  teacherForClass,
  getRoster,
  updateClass,
  deleteClass,
};
