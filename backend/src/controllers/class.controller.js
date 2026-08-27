const Class = require("../models/Class");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");
const escapeRegex = require("../utils/escapeRegex");

const getClasses = asyncHandler(async (req, res) => {
  const { campusId, search } = req.query;
  const filter = { ...req.tenantFilter };
  if (campusId) filter.campusId = campusId;
  if (search) {
    filter.$or = [
      { name: { $regex: escapeRegex(search), $options: "i" } },
      { grade: { $regex: escapeRegex(search), $options: "i" } },
      { section: { $regex: escapeRegex(search), $options: "i" } },
    ];
  }

  const classes = await Class.find(filter)
    .populate("classTeacherId", "name email grNumber phone")
    .sort({ grade: 1, name: 1 });

  return success(res, classes, "Classes fetched");
});

const getClassById = asyncHandler(async (req, res) => {
  const cls = await Class.findOne({ _id: req.params.id, ...req.tenantFilter })
    .populate("classTeacherId", "name email grNumber phone");
  if (!cls) throw new ApiError(404, "Class not found");
  return success(res, cls, "Class fetched");
});

const getClassRoster = asyncHandler(async (req, res) => {
  const cls = await Class.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!cls) throw new ApiError(404, "Class not found");

  const students = await User.find({
    schoolId: cls.schoolId,
    campusId: cls.campusId,
    classId: cls._id,
    role: "student",
    isActive: true,
  }).sort({ grNumber: 1, name: 1 });

  return success(res, students, "Class roster fetched");
});

const createClass = asyncHandler(async (req, res) => {
  const { name, grade, section, classTeacherId, room, capacity, subjects, campusId } = req.body;
  if (!name || !grade) throw new ApiError(400, "name and grade are required");

  let { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  // Fallback: if targetCampusId is not resolved, default to the school's first/main campus
  if (targetSchoolId && !targetCampusId) {
    const Campus = require("../models/Campus");
    const firstCampus = await Campus.findOne({ schoolId: targetSchoolId }).sort({ campusNo: 1 });
    if (firstCampus) {
      targetCampusId = firstCampus._id;
    }
  }

  if (!targetSchoolId || !targetCampusId) {
    throw new ApiError(400, "schoolId and campusId are required");
  }

  const newClass = await Class.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    name,
    grade,
    section: section || "A",
    classTeacherId: classTeacherId || null,
    room: room || "",
    capacity: capacity || 40,
    subjects: Array.isArray(subjects) ? subjects : [],
  });

  return success(res, newClass, "Class created successfully", 201);
});

const updateClass = asyncHandler(async (req, res) => {
  const cls = await Class.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!cls) throw new ApiError(404, "Class not found");

  const fields = ["name", "grade", "section", "classTeacherId", "room", "capacity", "subjects", "isActive"];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) {
      cls[field] = req.body[field];
    }
  });

  await cls.save();
  return success(res, cls, "Class updated successfully");
});

const deleteClass = asyncHandler(async (req, res) => {
  const cls = await Class.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!cls) throw new ApiError(404, "Class not found");

  await Class.deleteOne({ _id: cls._id });
  return success(res, { id: req.params.id }, "Class deleted successfully");
});

module.exports = {
  getClasses,
  getClassById,
  getClassRoster,
  createClass,
  updateClass,
  deleteClass,
};
