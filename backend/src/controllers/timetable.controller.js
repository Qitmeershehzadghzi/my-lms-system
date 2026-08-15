const Timetable = require("../models/Timetable");
const Class = require("../models/Class");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");

const getTimetables = asyncHandler(async (req, res) => {
  const { classId, teacherId, day } = req.query;
  const filter = { ...req.tenantFilter };
  if (classId && classId !== "all") filter.classId = classId;
  if (teacherId && teacherId !== "all") filter.teacherId = teacherId;
  if (day && day !== "all") filter.day = day;

  const timetable = await Timetable.find(filter)
    .populate("classId", "name grade section")
    .populate("teacherId", "name email grNumber")
    .sort({ day: 1, timeSlot: 1 });

  return success(res, timetable, "Timetables fetched");
});

const getMyTimetable = asyncHandler(async (req, res) => {
  const user = req.user;
  const filter = { ...req.tenantFilter };

  if (user.role === "teacher") {
    filter.teacherId = user.id;
  } else if (user.role === "student" && user.classId) {
    filter.classId = user.classId;
  }

  const timetable = await Timetable.find(filter)
    .populate("classId", "name grade section")
    .populate("teacherId", "name email grNumber")
    .sort({ day: 1, timeSlot: 1 });

  return success(res, timetable, "My timetable fetched");
});

const createTimetable = asyncHandler(async (req, res) => {
  const { classId, day, timeSlot, subject, teacherId, room, campusId } = req.body;
  if (!classId || !day || !timeSlot || !subject || !teacherId) {
    throw new ApiError(400, "classId, day, timeSlot, subject, and teacherId are required");
  }

  let { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  // Robust campus fallback: If targetCampusId is missing, resolve from selected Class document or tenantCampusId
  if (!targetCampusId && classId) {
    const classObj = await Class.findById(classId);
    if (classObj && classObj.campusId) {
      targetCampusId = classObj.campusId;
    }
  }

  if (!targetCampusId) {
    targetCampusId = req.tenantCampusId || null;
  }

  if (!targetCampusId) {
    throw new ApiError(400, "campusId is required to create a timetable entry");
  }

  const newEntry = await Timetable.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    classId,
    day,
    timeSlot,
    subject,
    teacherId,
    room: room || "",
  });

  const populated = await Timetable.findById(newEntry._id)
    .populate("classId", "name grade section")
    .populate("teacherId", "name email grNumber");

  return success(res, populated, "Timetable entry created", 201);
});

const updateTimetable = asyncHandler(async (req, res) => {
  const entry = await Timetable.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!entry) throw new ApiError(404, "Timetable entry not found");

  const fields = ["day", "timeSlot", "subject", "teacherId", "room", "isActive"];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) entry[field] = req.body[field];
  });

  await entry.save();
  const populated = await Timetable.findById(entry._id)
    .populate("classId", "name grade section")
    .populate("teacherId", "name email grNumber");

  return success(res, populated, "Timetable entry updated");
});

const deleteTimetable = asyncHandler(async (req, res) => {
  const entry = await Timetable.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!entry) throw new ApiError(404, "Timetable entry not found");

  await Timetable.deleteOne({ _id: entry._id });
  return success(res, { id: req.params.id }, "Timetable entry deleted");
});

module.exports = {
  getTimetables,
  getMyTimetable,
  createTimetable,
  updateTimetable,
  deleteTimetable,
};
