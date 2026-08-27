const crypto = require("crypto");
const User = require("../models/User.model");
const School = require("../models/School");
const Campus = require("../models/Campus");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const env = require("../config/env");
const {
  publicUser,
  generateTemporaryPassword,
  generateGRNumber,
  resolveCampusForActor,
  buildIdCardData,
  resetUserPassword,
  softDeleteUser,
  DEFAULT_USER_PASSWORD,
} = require("../services/user.service");
const { bulkImportTeachers: bulkImportTeachersService } = require("../services/import.service");
const { generateUniqueQrString } = require("../services/qr.service");
const { sendNotification } = require("../services/notification.service");
const escapeRegex = require("../utils/escapeRegex");

/**
 * POST /campuses/:campusId/teachers  (campus-scoped, primary)
 * POST /teachers                     (alias with body.campusId)
 * Creates a teacher in the campus with a generated GR number.
 * body: { name, email, phone?, employeeNo?, subject?, classIds?, status?, campusId? }
 */
const createTeacher = asyncHandler(async (req, res) => {
  let campus = req.campus || null;
  if (!campus) {
    campus = await resolveCampusForActor(req.user, req.body.campusId, {
      forceOwn: req.user.role === "principal",
    });
    if (!campus) throw new ApiError(400, "campusId is required (or use /campuses/:campusId/teachers)");
  }
  const school = await School.findById(campus.schoolId);
  if (!school) throw new ApiError(404, "School not found");

  const { name, email, phone, password, employeeNo, subject, classIds, status } = req.body;
  if (!name) throw new ApiError(400, "name is required");

  const generatedEmployeeNo = employeeNo || `EMP-${crypto.randomInt(10000, 99999)}`;
  
  // Custom or default password
  const userPassword = (password && password.trim()) ? password.trim() : DEFAULT_USER_PASSWORD;
  const mustChange = Boolean(password && password.trim()) ? false : env.forcePasswordChangeOnCreate;
  const teacher = await User.create({
    name,
    email,
    phone: phone || "",
    role: "teacher",
    schoolId: campus.schoolId,
    campusId: campus._id,
    employeeNo: generatedEmployeeNo,
    subject: subject || "",
    classIds: classIds || [],
    isActive: status !== "inactive",
    grNumber: await generateGRNumber(school, campus),
    qrCode: generateUniqueQrString(),
    mustChangePassword: mustChange,
    password: userPassword,
  });

  await sendNotification(teacher.email, "Teacher account created", `GR: ${teacher.grNumber} | Temporary password: ${userPassword}`);

  return success(
    res,
    { ...publicUser(teacher), idCard: buildIdCardData(teacher, school, campus), tempPassword: userPassword },
    "Teacher created",
    201
  );
});

/**
 * GET /api/teachers?campusId=&classId=&status=&search=
 */
const getTeachers = asyncHandler(async (req, res) => {
  const { campusId, classId, status, search } = req.query;
  const filter = { ...req.tenantFilter, role: "teacher" };
  if (campusId) filter.campusId = campusId;
  if (classId) filter.classIds = classId;
  if (status) filter.isActive = status === "active";
  if (search) {
    filter.$or = [
      { name: { $regex: escapeRegex(search), $options: "i" } },
      { employeeNo: { $regex: escapeRegex(search), $options: "i" } },
      { grNumber: { $regex: escapeRegex(search), $options: "i" } },
    ];
  }

  const teachers = await User.find(filter).sort({ createdAt: -1 });
  return success(res, teachers.map(publicUser), "Teachers fetched");
});

/**
 * GET /api/teachers/for-class/:classId
 */
const teachersForClass = asyncHandler(async (req, res) => {
  const teachers = await User.find({
    ...req.tenantFilter,
    role: "teacher",
    isActive: true,
    classIds: req.params.classId,
  });
  return success(res, teachers.map(publicUser), "Class teachers fetched");
});

/**
 * GET /api/teachers/:id
 */
const getTeacherById = asyncHandler(async (req, res) => {
  const teacher = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "teacher" });
  if (!teacher) throw new ApiError(404, "Teacher not found");
  return success(res, publicUser(teacher), "Teacher fetched");
});

/**
 * PUT /api/teachers/:id
 */
const updateTeacher = asyncHandler(async (req, res) => {
  const teacher = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "teacher" });
  if (!teacher) throw new ApiError(404, "Teacher not found");

  const allowed = ["name", "email", "phone", "employeeNo", "subject", "classIds", "department", "designation", "isActive"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) teacher[key] = req.body[key];
  }

  // Campus transfer: regenerate the GR number. Principals may only move
  // teachers within their OWN campus (isolation).
  if (req.body.campusId !== undefined && req.body.campusId !== teacher.campusId?.toString()) {
    const school = await School.findById(teacher.schoolId);
    const campus = await resolveCampusForActor(req.user, req.body.campusId, {
      forceOwn: req.user.role === "principal",
    });
    if (!campus) throw new ApiError(400, "campusId is required");
    teacher.campusId = campus._id;
    teacher.grNumber = await generateGRNumber(school, campus);
  }

  await teacher.save();
  return success(res, publicUser(teacher), "Teacher updated");
});

/**
 * DELETE /api/teachers/:id — soft delete (record is hidden, not destroyed).
 */
const deleteTeacher = asyncHandler(async (req, res) => {
  const teacher = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "teacher" });
  if (!teacher) throw new ApiError(404, "Teacher not found");
  await softDeleteUser(teacher);
  return success(res, { id: teacher._id.toString(), deleted: true }, "Teacher deleted");
});

/**
 * PUT /api/teachers/:id/status — suspend / activate.
 */
const setTeacherStatus = asyncHandler(async (req, res) => {
  const teacher = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "teacher" });
  if (!teacher) throw new ApiError(404, "Teacher not found");
  teacher.isActive = req.body.status === "active";
  await teacher.save();
  return success(res, publicUser(teacher), `Teacher ${req.body.status === "active" ? "activated" : "suspended"}`);
});

/**
 * PUT /api/teachers/:id/reset-password
 */
const resetTeacherPassword = asyncHandler(async (req, res) => {
  const teacher = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "teacher" });
  if (!teacher) throw new ApiError(404, "Teacher not found");

  let tempPassword;
  if (req.body.password) {
    tempPassword = req.body.password;
    teacher.password = tempPassword;
    teacher.mustChangePassword = true;
    await teacher.save();
  } else {
    ({ tempPassword } = await resetUserPassword(teacher._id));
  }

  await sendNotification(teacher.email, "Password reset", `Your new temporary password: ${tempPassword}`);

  return success(res, { id: teacher._id.toString(), tempPassword, mustChangePassword: true }, "Teacher password reset");
});

/**
 * GET /api/teachers/:id/id-card
 */
const getTeacherIdCard = asyncHandler(async (req, res) => {
  const teacher = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "teacher" });
  if (!teacher) throw new ApiError(404, "Teacher not found");
  const [school, campus] = await Promise.all([
    teacher.schoolId ? School.findById(teacher.schoolId) : null,
    teacher.campusId ? Campus.findById(teacher.campusId) : null,
  ]);
  return success(res, buildIdCardData(teacher, school, campus), "Teacher ID card");
});

/**
 * POST /api/teachers/bulk-import
 * Principal/Admin bulk imports teachers via Excel/CSV parsed rows.
 */
const bulkImportTeachers = asyncHandler(async (req, res) => {
  const rows = Array.isArray(req.body) ? req.body : (req.body.teachers || req.body.rows || []);
  const campusId = req.body.campusId || null;

  const result = await bulkImportTeachersService({
    actor: req.user,
    campusId,
    rows,
  });

  return success(
    res,
    result,
    `Bulk import complete: ${result.imported} teachers created, ${result.failed} failed`,
    201
  );
});

module.exports = {
  createTeacher,
  bulkImportTeachers,
  getTeachers,
  teachersForClass,
  getTeacherById,
  updateTeacher,
  deleteTeacher,
  setTeacherStatus,
  resetTeacherPassword,
  getTeacherIdCard,
};
