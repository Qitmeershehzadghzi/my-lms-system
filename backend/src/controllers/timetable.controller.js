const dayjs = require("dayjs");
const Timetable = require("../models/Timetable.model");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// timetableApi.forClass(classId)
const forClass = asyncHandler(async (req, res) => {
  const entries = await Timetable.find({ classId: req.params.classId, schoolId: req.user.schoolId });
  return success(res, entries, "Timetable fetched");
});

// timetableApi.forTeacher(teacherId)
const forTeacher = asyncHandler(async (req, res) => {
  const entries = await Timetable.find({ teacherId: req.params.teacherId, schoolId: req.user.schoolId });
  return success(res, entries, "Timetable fetched");
});

// timetableApi.todayForClass(classId)
const todayForClass = asyncHandler(async (req, res) => {
  const day = dayjs().format("dddd");
  const entries = await Timetable.find({ classId: req.params.classId, schoolId: req.user.schoolId, day });
  return success(res, entries, "Today's timetable fetched");
});

// timetableApi.todayForTeacher(teacherId)
const todayForTeacher = asyncHandler(async (req, res) => {
  const day = dayjs().format("dddd");
  const entries = await Timetable.find({ teacherId: req.params.teacherId, schoolId: req.user.schoolId, day });
  return success(res, entries, "Today's timetable fetched");
});

// admin-panel — build/edit full timetable
const createEntry = asyncHandler(async (req, res) => {
  const entry = await Timetable.create({ ...req.body, schoolId: req.user.schoolId });
  return success(res, entry, "Timetable entry created", 201);
});

const updateEntry = asyncHandler(async (req, res) => {
  const entry = await Timetable.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    req.body,
    { new: true }
  );
  return success(res, entry, "Timetable entry updated");
});

const deleteEntry = asyncHandler(async (req, res) => {
  await Timetable.findOneAndDelete({ _id: req.params.id, schoolId: req.user.schoolId });
  return success(res, null, "Timetable entry deleted");
});

module.exports = { forClass, forTeacher, todayForClass, todayForTeacher, createEntry, updateEntry, deleteEntry };
