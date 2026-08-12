const Exam = require("../models/Exam");
const ExamSchedule = require("../models/ExamSchedule");
const ExamResult = require("../models/ExamResult");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");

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

module.exports = {
  getExams,
  getExamById,
  createExam,
  updateExam,
  deleteExam,
  getExamSchedules,
  createExamSchedule,
  enterExamResults,
  getExamResults,
  getMyExamResults,
  getChildExamResults,
  getMeritList,
};
