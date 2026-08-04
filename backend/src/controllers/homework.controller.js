const dayjs = require("dayjs");
const Homework = require("../models/Homework.model");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// homeworkApi.forClass(classId)
const forClass = asyncHandler(async (req, res) => {
  const homework = await Homework.find({ classId: req.params.classId, schoolId: req.user.schoolId }).sort({ dueDate: -1 });
  return success(res, homework, "Homework fetched");
});

// homeworkApi.forStudent(studentId) — attaches `mySubmission` per item
const forStudent = asyncHandler(async (req, res) => {
  if (req.user.role === "student" && String(req.user.id) !== req.params.studentId) throw new ApiError(403, "You can only view your own homework");
  const student = await User.findOne({ _id: req.params.studentId, schoolId: req.user.schoolId, role: "student" });
  if (!student) throw new ApiError(404, "Student not found");

  const homework = await Homework.find({ classId: student.classId, schoolId: req.user.schoolId }).sort({ dueDate: -1 });
  const withSubmission = homework.map((hw) => {
    const obj = hw.toJSON();
    obj.mySubmission = obj.submissions.find((s) => s.studentId.toString() === req.params.studentId) || null;
    return obj;
  });
  return success(res, withSubmission, "Homework fetched");
});

// homeworkApi.forTeacher(teacherId)
const forTeacher = asyncHandler(async (req, res) => {
  if (req.user.role === "teacher" && String(req.user.id) !== req.params.teacherId) throw new ApiError(403, "You can only view your own homework");
  const homework = await Homework.find({ teacherId: req.params.teacherId, schoolId: req.user.schoolId }).sort({ dueDate: -1 });
  return success(res, homework, "Homework fetched");
});

// homeworkApi.postHomework(item)
const postHomework = asyncHandler(async (req, res) => {
  const { title, description, classId, dueDate } = req.body;
  const students = await User.find({ classId, role: "student" });
  const submissions = students.map((s) => ({ studentId: s._id, status: "pending" }));

  const homework = await Homework.create({
    schoolId: req.user.schoolId,
    classId,
    teacherId: req.user.id,
    title,
    description,
    dueDate,
    submissions,
  });
  return success(res, homework, "Homework posted", 201);
});

// homeworkApi.submitHomework(homeworkId, studentId, fileName)
const submitHomework = asyncHandler(async (req, res) => {
  const { studentId, fileName } = req.body;
  if (String(req.user.id) !== String(studentId)) throw new ApiError(403, "You can only submit your own homework");
  const homework = await Homework.findOne({ _id: req.params.homeworkId, schoolId: req.user.schoolId });
  if (!homework) throw new ApiError(404, "Homework not found");

  const submission = homework.submissions.find((s) => s.studentId.toString() === studentId);
  if (!submission) throw new ApiError(404, "Submission slot not found for this student");

  submission.status = "submitted";
  submission.fileName = fileName;
  submission.submittedAt = new Date();
  await homework.save();

  return success(res, submission, "Homework submitted");
});

// homeworkApi.gradeSubmission(homeworkId, studentId, grade, feedback)
const gradeSubmission = asyncHandler(async (req, res) => {
  const { studentId, grade, feedback } = req.body;
  const homework = await Homework.findOne({ _id: req.params.homeworkId, schoolId: req.user.schoolId });
  if (!homework) throw new ApiError(404, "Homework not found");
  if (req.user.role === "teacher" && String(homework.teacherId) !== String(req.user.id)) throw new ApiError(403, "You can only grade your own homework");

  const submission = homework.submissions.find((s) => s.studentId.toString() === studentId);
  if (!submission) throw new ApiError(404, "Submission not found");

  submission.status = "graded";
  submission.grade = grade;
  submission.feedback = feedback;
  await homework.save();

  return success(res, submission, "Submission graded");
});

// homeworkApi.submissionsFor(homeworkId) -> attaches studentName, rollNo
const submissionsFor = asyncHandler(async (req, res) => {
  const homework = await Homework.findOne({ _id: req.params.homeworkId, schoolId: req.user.schoolId });
  if (!homework) throw new ApiError(404, "Homework not found");
  if (req.user.role === "teacher" && String(homework.teacherId) !== String(req.user.id)) throw new ApiError(403, "You can only grade your own homework");

  const studentIds = homework.submissions.map((s) => s.studentId);
  const students = await User.find({ _id: { $in: studentIds } });
  const studentMap = Object.fromEntries(students.map((s) => [s._id.toString(), s]));

  const enriched = homework.submissions.map((s) => ({
    ...s.toObject(),
    studentName: studentMap[s.studentId.toString()]?.name,
    rollNo: studentMap[s.studentId.toString()]?.rollNo,
  }));

  return success(res, enriched, "Submissions fetched");
});

module.exports = { forClass, forStudent, forTeacher, postHomework, submitHomework, gradeSubmission, submissionsFor };
