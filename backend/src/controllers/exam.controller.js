const Exam = require("../models/Exam");
const ExamSchedule = require("../models/ExamSchedule");
const ExamResult = require("../models/ExamResult");
const User = require("../models/User.model");
const School = require("../models/School");
const Campus = require("../models/Campus");
const Class = require("../models/Class");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");
const { generateReportCardPdf } = require("../services/reportCardPdf.service");

const getExams = asyncHandler(async (req, res) => {
  const { campusId, status } = req.query;
  const filter = { ...req.tenantFilter };
  if (campusId) filter.campusId = campusId;
  if (status) filter.status = status;

  const exams = await Exam.find(filter).sort({ startDate: -1 });
  return success(res, exams, "Exams fetched");
});

const getExamById = asyncHandler(async (req, res) => {
  const exam = await Exam.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!exam) throw new ApiError(404, "Exam not found");
  const schedules = await ExamSchedule.find({ examId: exam._id })
    .populate("classId", "name grade section");
  return success(res, { exam, schedules }, "Exam details fetched");
});

const createExam = asyncHandler(async (req, res) => {
  const { title, examType, startDate, endDate, description, campusId } = req.body;
  if (!title || !startDate || !endDate) {
    throw new ApiError(400, "title, startDate, and endDate are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const exam = await Exam.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    title,
    examType: examType || "Midterm",
    startDate,
    endDate,
    description: description || "",
  });

  return success(res, exam, "Exam created successfully", 201);
});

const updateExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!exam) throw new ApiError(404, "Exam not found");

  const fields = ["title", "examType", "startDate", "endDate", "status", "description", "isActive"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) exam[f] = req.body[f];
  });

  await exam.save();
  return success(res, exam, "Exam updated successfully");
});

const deleteExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!exam) throw new ApiError(404, "Exam not found");

  await Exam.deleteOne({ _id: exam._id });
  await ExamSchedule.deleteMany({ examId: exam._id });
  await ExamResult.deleteMany({ examId: exam._id });

  return success(res, { id: req.params.id }, "Exam deleted successfully");
});

const getExamSchedules = asyncHandler(async (req, res) => {
  const { examId, classId } = req.query;
  const filter = { ...req.tenantFilter };
  if (examId) filter.examId = examId;
  if (classId) filter.classId = classId;

  const schedules = await ExamSchedule.find(filter)
    .populate("examId", "title examType")
    .populate("classId", "name grade section")
    .sort({ date: 1 });

  return success(res, schedules, "Exam schedules fetched");
});

const createExamSchedule = asyncHandler(async (req, res) => {
  const { examId, classId, subject, date, startTime, endTime, room, maxMarks, campusId } = req.body;
  if (!examId || !classId || !subject || !date) {
    throw new ApiError(400, "examId, classId, subject, and date are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const schedule = await ExamSchedule.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    examId,
    classId,
    subject,
    date,
    startTime: startTime || "09:00 AM",
    endTime: endTime || "12:00 PM",
    room: room || "",
    maxMarks: maxMarks || 100,
  });

  return success(res, schedule, "Exam schedule created", 201);
});

const enterExamResults = asyncHandler(async (req, res) => {
  const { examId, classId, subject, results } = req.body; // results: [{ studentId, marksObtained, maxMarks, grade, remarks }]
  if (!examId || !classId || !results || !Array.isArray(results)) {
    throw new ApiError(400, "examId, classId, and results array are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, req.body.campusId);

  const saved = [];
  for (const item of results) {
    const filter = {
      schoolId: targetSchoolId,
      campusId: targetCampusId,
      examId,
      studentId: item.studentId,
      subject,
    };

    const update = {
      classId,
      marksObtained: Number(item.marksObtained) || 0,
      maxMarks: Number(item.maxMarks) || 100,
      grade: item.grade || (item.marksObtained >= 80 ? "A+" : item.marksObtained >= 70 ? "A" : item.marksObtained >= 60 ? "B" : "C"),
      remarks: item.remarks || "",
      enteredBy: req.user.id,
    };

    const record = await ExamResult.findOneAndUpdate(filter, update, { upsert: true, new: true });
    saved.push(record);
  }

  return success(res, saved, "Exam results recorded");
});

const getExamResults = asyncHandler(async (req, res) => {
  const { examId, classId, studentId, subject } = req.query;
  const filter = { ...req.tenantFilter };
  if (examId) filter.examId = examId;
  if (classId) filter.classId = classId;
  if (studentId) filter.studentId = studentId;
  if (subject) filter.subject = subject;

  const results = await ExamResult.find(filter)
    .populate("examId", "title examType")
    .populate("studentId", "name grNumber email")
    .populate("classId", "name grade section")
    .sort({ marksObtained: -1 });

  return success(res, results, "Exam results fetched");
});

const getMyExamResults = asyncHandler(async (req, res) => {
  const filter = {
    ...req.tenantFilter,
    studentId: req.user.id,
  };

  const results = await ExamResult.find(filter)
    .populate("examId", "title examType")
    .populate("classId", "name grade section")
    .sort({ createdAt: -1 });

  return success(res, results, "My exam results fetched");
});

const getChildExamResults = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const parent = await User.findById(req.user.id);
  const allowed = (parent?.childrenIds || []).some((id) => id.toString() === studentId);
  if (!allowed && req.user.role === "parent") {
    throw new ApiError(403, "You can only view results of your linked children");
  }

  const results = await ExamResult.find({ studentId, ...req.tenantFilter })
    .populate("examId", "title examType")
    .populate("classId", "name grade section")
    .sort({ createdAt: -1 });

  return success(res, results, "Child exam results fetched");
});

const getMeritList = asyncHandler(async (req, res) => {
  const { examId, classId } = req.query;
  const filter = { ...req.tenantFilter };
  if (examId) filter.examId = examId;
  if (classId) filter.classId = classId;

  const results = await ExamResult.find(filter)
    .populate("studentId", "name grNumber")
    .populate("classId", "name grade section");

  // Aggregate totals per student
  const studentMap = {};
  results.forEach((r) => {
    const sId = r.studentId?._id?.toString() || r.studentId?.toString();
    if (!sId) return;
    if (!studentMap[sId]) {
      studentMap[sId] = {
        student: r.studentId,
        class: r.classId,
        totalObtained: 0,
        totalMax: 0,
        subjectsCount: 0,
      };
    }
    studentMap[sId].totalObtained += r.marksObtained;
    studentMap[sId].totalMax += r.maxMarks;
    studentMap[sId].subjectsCount += 1;
  });

  const meritList = Object.values(studentMap)
    .map((item) => ({
      ...item,
      percentage: item.totalMax > 0 ? Number(((item.totalObtained / item.totalMax) * 100).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.percentage - a.percentage)
    .map((item, index) => ({ ...item, rank: index + 1 }));

  return success(res, meritList, "Merit list generated");
});

/**
 * PUT /api/exams/:id/publish  { published: boolean }
 * Publishes / unpublishes an exam — portals see results only once published.
 */
const setPublished = asyncHandler(async (req, res) => {
  const exam = await Exam.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!exam) throw new ApiError(404, "Exam not found");

  exam.published = req.body.published !== undefined ? Boolean(req.body.published) : !exam.published;
  await exam.save();
  return success(res, exam, exam.published ? "Exam results published" : "Exam results unpublished");
});

/**
 * GET /api/exams/results/for-class?examId=&classId=
 * All result rows for an exam (optionally filtered by class). Used by the
 * admin panel Results Overview table — works with no filters too.
 */
const getResultsForClass = asyncHandler(async (req, res) => {
  const { examId, classId } = req.query;
  const filter = { ...req.tenantFilter };
  if (examId) filter.examId = examId;
  if (classId && classId !== "all") filter.classId = classId;

  const results = await ExamResult.find(filter)
    .populate("examId", "title examType")
    .populate("studentId", "name grNumber email")
    .populate("classId", "name grade section")
    .sort({ marksObtained: -1 });

  return success(res, results, "Exam results fetched");
});

/**
 * GET /api/exams/results/for-student/:studentId?examId=
 * Subject-wise marks for a single student across an exam (report card).
 */
const getResultForStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const { examId } = req.query;
  const filter = { ...req.tenantFilter, studentId };
  if (examId) filter.examId = examId;

  const results = await ExamResult.find(filter)
    .populate("examId", "title examType startDate endDate")
    .populate("classId", "name grade section")
    .sort({ subject: 1 });

  const totalObtained = results.reduce((sum, r) => sum + r.marksObtained, 0);
  const totalMax = results.reduce((sum, r) => sum + r.maxMarks, 0);

  return success(
    res,
    {
      results,
      summary: {
        totalObtained,
        totalMax,
        percentage: totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(2)) : 0,
        subjectsCount: results.length,
      },
    },
    "Student exam results fetched"
  );
});

/**
 * PUT /api/exams/results/:id  { marks: { marksObtained?, maxMarks?, grade?, remarks? } }
 * Updates a single result row (marks entry / correction).
 */
const updateResult = asyncHandler(async (req, res) => {
  const result = await ExamResult.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!result) throw new ApiError(404, "Result not found");

  const marks = req.body.marks || req.body;
  if (marks.marksObtained !== undefined) result.marksObtained = Number(marks.marksObtained) || 0;
  if (marks.maxMarks !== undefined) result.maxMarks = Number(marks.maxMarks) || 100;
  if (marks.grade !== undefined) result.grade = marks.grade;
  if (marks.remarks !== undefined) result.remarks = marks.remarks;

  if (marks.marksObtained !== undefined && !marks.grade) {
    const m = result.marksObtained;
    result.grade = m >= 80 ? "A+" : m >= 70 ? "A" : m >= 60 ? "B" : m >= 50 ? "C" : "D";
  }

  result.enteredBy = req.user.id;
  await result.save();
  return success(res, result, "Result updated");
});

/**
 * GET /api/exams/results/student/:studentId/pdf?examId=
 * Generates and streams official Pakistani Urdu-ready report card PDF.
 */
const downloadReportCardPdf = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const { examId } = req.query;

  // Authorization check for student / parent
  if (req.user.role === "student" && req.user.id !== studentId) {
    throw new ApiError(403, "You can only download your own result card");
  }
  if (req.user.role === "parent") {
    const parent = await User.findById(req.user.id);
    const allowed = (parent?.childrenIds || []).some((id) => id.toString() === studentId);
    if (!allowed) throw new ApiError(403, "You can only download your linked child's result card");
  }

  const student = await User.findById(studentId);
  if (!student) throw new ApiError(404, "Student not found");

  const filter = { ...req.tenantFilter, studentId };
  if (examId) filter.examId = examId;

  const [results, school, campus, classObj, exam] = await Promise.all([
    ExamResult.find(filter).sort({ subject: 1 }),
    School.findById(student.schoolId),
    Campus.findById(student.campusId),
    Class.findById(student.classId),
    examId ? Exam.findById(examId) : Exam.findOne({ schoolId: student.schoolId }).sort({ startDate: -1 }),
  ]);

  if (results.length === 0) {
    throw new ApiError(404, "No exam results recorded for this student");
  }

  // Calculate Rank within Class for this exam
  let rank = 1;
  let totalStudents = 1;
  if (student.classId && exam) {
    const classResults = await ExamResult.find({
      schoolId: student.schoolId,
      classId: student.classId,
      examId: exam._id,
    });
    const map = {};
    classResults.forEach((r) => {
      const sId = r.studentId.toString();
      map[sId] = (map[sId] || 0) + (r.marksObtained || 0);
    });
    const sorted = Object.entries(map).sort((a, b) => b[1] - a[1]);
    totalStudents = sorted.length;
    const rIdx = sorted.findIndex(([sId]) => sId === student._id.toString());
    if (rIdx >= 0) rank = rIdx + 1;
  }

  const pdfBuffer = await generateReportCardPdf({
    student,
    classObj,
    exam,
    results,
    school,
    campus,
    rank,
    totalStudents,
  });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="report-card-${student.grNumber || student._id}.pdf"`);
  return res.send(pdfBuffer);
});

module.exports = {
  getExams,
  getExamById,
  createExam,
  updateExam,
  deleteExam,
  setPublished,
  getExamSchedules,
  createExamSchedule,
  enterExamResults,
  getExamResults,
  getResultsForClass,
  getResultForStudent,
  updateResult,
  getMyExamResults,
  getChildExamResults,
  getMeritList,
  downloadReportCardPdf,
};
