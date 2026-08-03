const dayjs = require("dayjs");
const Timetable = require("../models/Timetable.model");
const User = require("../models/User.model");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// Adds teacherName (admin-panel Timetable grid shows it on each slot)
const decorateEntries = async (entries) => {
  const teacherIds = entries.map((e) => e.teacherId).filter(Boolean);
  const teachers = teacherIds.length ? await User.find({ _id: { $in: teacherIds } }).select("name") : [];
  const nameById = new Map(teachers.map((t) => [t._id.toString(), t.name]));
  return entries.map((e) => ({
    ...(e.toJSON ? e.toJSON() : e),
    teacherName: nameById.get(String(e.teacherId)) ?? "—",
  }));
};

// Maps an admin-panel period number to start/end times (40-minute periods from 08:00)
const timesFromPeriod = (period) => {
  if (!period) return { start: "", end: "" };
  const startMin = 8 * 60 + (period - 1) * 40;
  const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return { start: fmt(startMin), end: fmt(startMin + 40) };
};

// timetableApi.forClass(classId) — also admin-panel timetableApi.getTimetable(classId)
const forClass = asyncHandler(async (req, res) => {
  const entries = await Timetable.find({ classId: req.params.classId, schoolId: req.user.schoolId });
  return success(res, await decorateEntries(entries), "Timetable fetched");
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

// admin-panel — build/edit full timetable (upsert per class/day/period like the mock saveSlot)
const createEntry = asyncHandler(async (req, res) => {
  const { classId, day, period, subject, teacherId, start, end } = req.body;
  const times = timesFromPeriod(period);
  const existing = await Timetable.findOne({ schoolId: req.user.schoolId, classId, day, period });
  if (existing) {
    existing.subject = subject;
    existing.teacherId = teacherId;
    existing.start = start || times.start;
    existing.end = end || times.end;
    await existing.save();
    return success(res, existing, "Timetable slot updated");
  }
  const entry = await Timetable.create({
    schoolId: req.user.schoolId,
    classId,
    day,
    period: period || null,
    subject,
    teacherId,
    start: start || times.start,
    end: end || times.end,
  });
  return success(res, entry, "Timetable entry created", 201);
});

const updateEntry = asyncHandler(async (req, res) => {
  const patch = { ...req.body };
  const entry = await Timetable.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    patch,
    { new: true }
  );
  return success(res, entry, "Timetable entry updated");
});

const deleteEntry = asyncHandler(async (req, res) => {
  await Timetable.findOneAndDelete({ _id: req.params.id, schoolId: req.user.schoolId });
  return success(res, null, "Timetable entry deleted");
});

module.exports = { forClass, forTeacher, todayForClass, todayForTeacher, createEntry, updateEntry, deleteEntry };
