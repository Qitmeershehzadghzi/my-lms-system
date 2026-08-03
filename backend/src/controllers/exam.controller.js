const { Exam, Result } = require("../models/Exam.model");
const Class = require("../models/Class.model");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { enrichResult, gradeFromPercentage } = require("../services/result.service");

// Decorates exams with the admin-panel `resultCount` column
const decorateExams = async (exams, schoolId) => {
  const ids = exams.map((e) => e._id);
  const counts = await Result.aggregate([
    { $match: { schoolId, examId: { $in: ids } } },
    { $group: { _id: "$examId", count: { $sum: 1 } } },
  ]);
  const countByExam = new Map(counts.map((c) => [c._id.toString(), c.count]));
  return exams.map((e) => ({
    ...(e.toJSON ? e.toJSON() : e),
    resultCount: countByExam.get(String(e._id)) ?? 0,
  }));
};

// examApi.listExams() / admin-panel examApi.getExams()
const listExams = asyncHandler(async (req, res) => {
  const exams = await Exam.find({ schoolId: req.user.schoolId }).sort({ date: -1 });
  return success(res, await decorateExams(exams, req.user.schoolId), "Exams fetched");
});

const createExam = asyncHandler(async (req, res) => {
  const exam = await Exam.create({ ...req.body, schoolId: req.user.schoolId });
  return success(res, exam, "Exam created", 201);
});

// examApi.updateExam(id, patch)
const updateExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    req.body,
    { new: true }
  );
  if (!exam) throw new ApiError(404, "Exam not found");
  return success(res, exam, "Exam updated");
});

// examApi.deleteExam(id) — also removes the exam's result rows
const deleteExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findOneAndDelete({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!exam) throw new ApiError(404, "Exam not found");
  await Result.deleteMany({ examId: exam._id, schoolId: req.user.schoolId });
  return success(res, null, "Exam deleted");
});

// admin-panel examApi.setPublished(id, published)
const setPublished = asyncHandler(async (req, res) => {
  const exam = await Exam.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    { published: req.body.published },
    { new: true }
  );
  if (!exam) throw new ApiError(404, "Exam not found");
  return success(res, exam, "Publish status updated");
});

// examApi.resultsForStudent(studentId)
const resultsForStudent = asyncHandler(async (req, res) => {
  const results = await Result.find({ studentId: req.params.studentId, schoolId: req.user.schoolId });
  const examIds = [...new Set(results.map((r) => r.examId.toString()))];
  const exams = await Exam.find({ _id: { $in: examIds } });
  const examMap = Object.fromEntries(exams.map((e) => [e._id.toString(), e]));

  const enriched = results.map((r) => enrichResult(r, examMap[r.examId.toString()]));
  return success(res, enriched, "Results fetched");
});

// examApi.forClass(classId, examId) — also serves admin-panel examApi.getResults(examId, classId)
// where classId may be "all". Rows are decorated with studentName/rollNo/className/pct/grade.
const forClass = asyncHandler(async (req, res) => {
  const { classId, examId } = req.query;
  const filter = { schoolId: req.user.schoolId };
  if (examId) filter.examId = examId;
  if (classId && classId !== "all") filter.classId = classId;
  const results = await Result.find(filter);

  const studentIds = results.map((r) => r.studentId);
  const classIds = results.map((r) => r.classId);
  const [students, classes] = await Promise.all([
    studentIds.length ? User.find({ _id: { $in: studentIds } }).select("name rollNo classId") : [],
    classIds.length ? Class.find({ _id: { $in: classIds } }).select("name") : [],
  ]);
  const studentById = new Map(students.map((s) => [s._id.toString(), s]));
  const classById = new Map(classes.map((c) => [c._id.toString(), c.name]));

  const rows = results.map((r) => {
    const obj = r.toJSON ? r.toJSON() : r;
    const s = studentById.get(String(r.studentId));
    const pct = obj.maxMarks > 0 ? Math.round((obj.marks / obj.maxMarks) * 100) : 0;
    return {
      ...obj,
      studentName: s?.name ?? "Unknown",
      rollNo: s?.rollNo ?? "—",
      className: classById.get(String(r.classId)) ?? "—",
      pct,
      grade: gradeFromPercentage(pct),
    };
  });
  return success(res, rows, "Class results fetched");
});

// examApi.updateResult(id, marks) — admin-panel ResultsOverview inline edit
const updateResult = asyncHandler(async (req, res) => {
  const result = await Result.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    { marks: req.body.marks },
    { new: true }
  );
  if (!result) throw new ApiError(404, "Result not found");
  return success(res, result, "Marks updated");
});

// examApi.saveMarks(entries) -> [{ examId, studentId, classId, subject, teacherId, marks, maxMarks }]
const saveMarks = asyncHandler(async (req, res) => {
  const entries = req.body.entries || req.body;
  let count = 0;
  for (const entry of entries) {
    await Result.findOneAndUpdate(
      { examId: entry.examId, studentId: entry.studentId, subject: entry.subject },
      { ...entry, schoolId: req.user.schoolId },
      { upsert: true, new: true }
    );
    count += 1;
  }
  return success(res, { count }, "Marks saved");
});

// admin-panel examApi.getMeritList(examId, classId)
// Returns the admin shape: { studentId, name, rollNo, className, avgPct, grade, gpa, rank }
const getMeritList = asyncHandler(async (req, res) => {
  const { examId, classId } = req.query;
  const filter = { schoolId: req.user.schoolId, examId };
  if (classId && classId !== "all") filter.classId = classId;
  const results = await Result.find(filter);

  const byStudent = new Map();
  for (const r of results) {
    const key = String(r.studentId);
    const entry = byStudent.get(key) || { totalMarks: 0, totalMaxMarks: 0 };
    entry.totalMarks += r.marks;
    entry.totalMaxMarks += r.maxMarks;
    byStudent.set(key, entry);
  }

  const studentIds = [...byStudent.keys()];
  const students = studentIds.length ? await User.find({ _id: { $in: studentIds } }).select("name rollNo classId") : [];
  const classIds = students.map((s) => s.classId).filter(Boolean);
  const classes = classIds.length ? await Class.find({ _id: { $in: classIds } }).select("name") : [];
  const classById = new Map(classes.map((c) => [c._id.toString(), c.name]));
  const studentById = new Map(students.map((s) => [s._id.toString(), s]));

  const rows = [...byStudent.entries()].map(([studentId, totals]) => {
    const s = studentById.get(studentId);
    const avgPct = totals.totalMaxMarks > 0 ? Math.round((totals.totalMarks / totals.totalMaxMarks) * 100) : 0;
    const grade = gradeFromPercentage(avgPct);
    return {
      studentId,
      name: s?.name ?? "Unknown",
      rollNo: s?.rollNo ?? "—",
      className: classById.get(String(s?.classId)) ?? "—",
      avgPct,
      grade,
      gpa: 0, // filled below with a 4.0-scale value
    };
  });

  // 4.0-scale GPA per admin-panel constants (A+/A = 4.0, B+ = 3.3, B = 3.0, C = 2.0, D = 1.0)
  const GPA = { "A+": 4.0, A: 4.0, "B+": 3.3, B: 3.0, C: 2.0, D: 1.0, F: 0.0 };
  rows.forEach((r) => {
    r.gpa = GPA[r.grade] ?? 0;
  });

  rows.sort((a, b) => b.avgPct - a.avgPct);
  rows.forEach((r, i) => {
    r.rank = i + 1;
  });

  return success(res, rows, "Merit list fetched");
});

module.exports = {
  listExams,
  createExam,
  updateExam,
  deleteExam,
  setPublished,
  resultsForStudent,
  forClass,
  saveMarks,
  updateResult,
  getMeritList,
};
