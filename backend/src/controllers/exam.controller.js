const { Exam, Result } = require("../models/Exam.model");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { enrichResult, buildMeritList } = require("../services/result.service");

// examApi.listExams()
const listExams = asyncHandler(async (req, res) => {
  const exams = await Exam.find({ schoolId: req.user.schoolId }).sort({ date: -1 });
  return success(res, exams, "Exams fetched");
});

const createExam = asyncHandler(async (req, res) => {
  const exam = await Exam.create({ ...req.body, schoolId: req.user.schoolId });
  return success(res, exam, "Exam created", 201);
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

// examApi.forClass(classId, examId)
const forClass = asyncHandler(async (req, res) => {
  const { classId, examId } = req.query;
  const filter = { schoolId: req.user.schoolId, classId };
  if (examId) filter.examId = examId;
  const results = await Result.find(filter);
  return success(res, results, "Class results fetched");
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
const getMeritList = asyncHandler(async (req, res) => {
  const { examId, classId } = req.query;
  const results = await Result.find({ schoolId: req.user.schoolId, examId, classId });

  const byStudent = {};
  for (const r of results) {
    const key = r.studentId.toString();
    if (!byStudent[key]) byStudent[key] = { studentId: key, totalMarks: 0, totalMaxMarks: 0 };
    byStudent[key].totalMarks += r.marks;
    byStudent[key].totalMaxMarks += r.maxMarks;
  }

  const students = await User.find({ _id: { $in: Object.keys(byStudent) } });
  const nameMap = Object.fromEntries(students.map((s) => [s._id.toString(), s.name]));

  const rows = Object.values(byStudent).map((r) => ({ ...r, studentName: nameMap[r.studentId] }));
  const merit = buildMeritList(rows);

  return success(res, merit, "Merit list fetched");
});

module.exports = {
  listExams,
  createExam,
  setPublished,
  resultsForStudent,
  forClass,
  saveMarks,
  getMeritList,
};
