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
  createOrLinkParent,
  resolveCampusForActor,
  resetUserPassword,
  softDeleteUser,
  buildIdCardData,
  DEFAULT_USER_PASSWORD,
} = require("../services/user.service");
const { bulkImportStudents: bulkImportStudentsService } = require("../services/import.service");
const { generateUniqueQrString } = require("../services/qr.service");
const { sendNotification } = require("../services/notification.service");
const escapeRegex = require("../utils/escapeRegex");

/**
 * Resolves the target campus for an admission:
 * 1. `req.campus` — set by the campus-scoped route (/campuses/:campusId/students)
 * 2. `body.campusId` — admin/superadmin
 * 3. the actor's own campus (principal)
 */
const resolveAdmissionCampus = async (req, body) => {
  if (req.campus) return req.campus;
  if (req.user.role === "principal") {
    const campus = await resolveCampusForActor(req.user, null, { forceOwn: true });
    if (!campus) throw new ApiError(400, "Your account has no campus assigned");
    return campus;
  }
  const campus = await resolveCampusForActor(req.user, body.campusId);
  if (!campus) throw new ApiError(400, "campusId is required (or use /campuses/:campusId/students)");
  return campus;
};

/**
 * POST /campuses/:campusId/students  (campus-scoped, primary)
 * POST /students                     (alias with body.campusId)
 * Principal creates students in their campus; the system generates the GR
 * number and optionally links/creates the parent account.
 * body: { name, email, phone?, classId?, guardian?, parentEmail?, parentPhone?, campusId? }
 */
const createStudent = asyncHandler(async (req, res) => {
  const campus = await resolveAdmissionCampus(req, req.body);
  const school = await School.findById(campus.schoolId);
  if (!school) throw new ApiError(404, "School not found");

  const { name, email, phone, classId, guardian, parentEmail, parentPhone, status } = req.body;
  if (!name) throw new ApiError(400, "name is required");

  // Custom or default password
  const userPassword = (req.body.password && req.body.password.trim()) ? req.body.password.trim() : DEFAULT_USER_PASSWORD;
  const mustChange = Boolean(req.body.password && req.body.password.trim()) ? false : env.forcePasswordChangeOnCreate;
  const student = await User.create({
    name,
    email,
    phone: phone || "",
    role: "student",
    schoolId: campus.schoolId,
    campusId: campus._id,
    classId: classId || null,
    admissionDate: new Date(),
    isActive: status !== "inactive",
    grNumber: await generateGRNumber(school, campus),
    qrCode: generateUniqueQrString(),
    mustChangePassword: mustChange,
    password: userPassword,
  });

  // Link or create the parent account (no duplicate parent accounts).
  let parentLink = null;
  if (req.body.parentId && req.body.parentId !== "none" && req.body.parentId !== "") {
    const parent = await User.findOne({ _id: req.body.parentId, schoolId: campus.schoolId, role: "parent" });
    if (parent) {
      if (!parent.childrenIds.some((id) => id.toString() === student._id.toString())) {
        parent.childrenIds.push(student._id);
        await parent.save();
      }
      student.parentId = parent._id;
      await student.save();
      parentLink = { id: parent._id.toString(), name: parent.name, email: parent.email, tempPassword: null, created: false };
    }
  } else if (guardian || parentEmail || parentPhone) {
    const pEmail = (parentEmail && parentEmail.trim()) ? parentEmail.trim().toLowerCase() : `parent.${student.grNumber || Date.now()}@school.local`;
    const { parent, tempPassword: parentPw, created } = await createOrLinkParent({
      schoolId: campus.schoolId,
      campusId: campus._id,
      name: guardian || `Parent of ${student.name}`,
      email: pEmail,
      phone: parentPhone || "",
      studentId: student._id,
    });
    student.parentId = parent._id;
    await student.save();
    parentLink = { id: parent._id.toString(), name: parent.name, email: parent.email, tempPassword: parentPw, created };
  }

  await sendNotification(student.email, "Student account created", `GR: ${student.grNumber} | Temporary password: ${userPassword}`);

  return success(
    res,
    { ...publicUser(student), tempPassword: userPassword, parent: parentLink },
    "Student admitted",
    201
  );
});

/**
 * GET /api/students?campusId=&classId=&status=&search=
 * Principal/teacher lists are automatically scoped to their campus.
 */
const getStudents = asyncHandler(async (req, res) => {
  const { campusId, classId, status, search } = req.query;
  const filter = { ...req.tenantFilter, role: "student" };
  if (campusId && campusId !== "all" && campusId !== "undefined") filter.campusId = campusId;
  if (classId && classId !== "all" && classId !== "undefined") filter.classId = classId;
  if (status && status !== "all" && status !== "undefined") filter.isActive = status === "active";
  if (search) {
    filter.$or = [
      { name: { $regex: escapeRegex(search), $options: "i" } },
      { grNumber: { $regex: escapeRegex(search), $options: "i" } },
    ];
  }

  const students = await User.find(filter)
    .populate("classId", "name grade section")
    .populate("parentId", "name email phone")
    .sort({ createdAt: -1 });

  const formatted = students.map((s) => {
    const base = publicUser(s);
    return {
      ...base,
      className: s.classId?.name ? `${s.classId.name} (${s.classId.grade}-${s.classId.section || "A"})` : "—",
      guardian: s.parentId?.name || "—",
      parentEmail: s.parentId?.email || "",
      parentPhone: s.parentId?.phone || "",
    };
  });
  return success(res, formatted, "Students fetched");
});

/**
 * GET /api/students/in-class/:classId — roster for marks/attendance screens.
 */
const studentsInClass = asyncHandler(async (req, res) => {
  const students = await User.find({
    ...req.tenantFilter,
    classId: req.params.classId,
    role: "student",
    isActive: true,
  }).sort({ grNumber: 1 });
  return success(res, students.map(publicUser), "Class roster fetched");
});

/**
 * GET /api/students/:id
 * Students may only read their own profile; parents only their children's.
 */
const getStudentById = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  if (req.user.role === "student" && targetId !== req.user.id) {
    throw new ApiError(403, "You can only view your own record");
  }
  if (req.user.role === "parent") {
    const parent = await User.findById(req.user.id);
    const allowed = (parent?.childrenIds || []).some((id) => id.toString() === targetId);
    if (!allowed) throw new ApiError(403, "You can only view your children's records");
  }

  const student = await User.findOne({ _id: targetId, ...req.tenantFilter, role: "student" });
  if (!student) throw new ApiError(404, "Student not found");
  return success(res, publicUser(student), "Student fetched");
});

/**
 * PUT /api/students/:id
 */
const updateStudent = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "student" });
  if (!student) throw new ApiError(404, "Student not found");

  if (req.body.name) student.name = req.body.name;
  if (req.body.email !== undefined) student.email = req.body.email;
  if (req.body.phone !== undefined) student.phone = req.body.phone;
  if (req.body.status !== undefined) student.isActive = req.body.status === "active";
  if (req.body.classId !== undefined) student.classId = req.body.classId || null;
  if (req.body.parentId !== undefined) student.parentId = req.body.parentId || null;

  // Campus transfer: regenerate the GR number (it embeds the campus number).
  // Principals may only move students within their OWN campus (isolation).
  if (req.body.campusId !== undefined && req.body.campusId !== student.campusId?.toString()) {
    const school = await School.findById(student.schoolId);
    const campus = await resolveCampusForActor(req.user, req.body.campusId, {
      forceOwn: req.user.role === "principal",
    });
    if (!campus) throw new ApiError(400, "campusId is required");
    student.campusId = campus._id;
    student.grNumber = await generateGRNumber(school, campus);
  }

  if (req.body.guardian) {
    const parent = await User.findOne({ schoolId: req.user.schoolId, role: "parent", name: req.body.guardian });
    if (parent) student.parentId = parent._id;
  }

  await student.save();
  return success(res, publicUser(student), "Student updated");
});

/**
 * DELETE /api/students/:id
 */
const deleteStudent = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "student" });
  if (!student) throw new ApiError(404, "Student not found");

  await softDeleteUser(student);
  // Unlink the student from any parent accounts.
  await User.updateMany({ schoolId: req.user.schoolId, role: "parent" }, { $pull: { childrenIds: student._id } });
  return success(res, { id: student._id.toString(), deleted: true }, "Student deleted");
});

/**
 * GET /api/students/:id/id-card — printable ID-card payload.
 * Same ownership rules as getStudentById: students may only fetch their own
 * card; parents only their children's. (The card contains the QR code + GR.)
 */
const getStudentIdCard = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  if (req.user.role === "student" && targetId !== req.user.id) {
    throw new ApiError(403, "You can only view your own record");
  }
  if (req.user.role === "parent") {
    const parent = await User.findById(req.user.id);
    const allowed = (parent?.childrenIds || []).some((id) => id.toString() === targetId);
    if (!allowed) throw new ApiError(403, "You can only view your children's records");
  }

  const student = await User.findOne({ _id: targetId, ...req.tenantFilter, role: "student" });
  if (!student) throw new ApiError(404, "Student not found");
  const [school, campus] = await Promise.all([
    student.schoolId ? School.findById(student.schoolId) : null,
    student.campusId ? Campus.findById(student.campusId) : null,
  ]);
  return success(res, buildIdCardData(student, school, campus), "Student ID card");
});

/**
 * PUT /api/students/:id/reset-password
 */
const resetStudentPassword = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "student" });
  if (!student) throw new ApiError(404, "Student not found");

  let tempPassword;
  if (req.body.password) {
    tempPassword = req.body.password;
    student.password = tempPassword;
    student.mustChangePassword = true;
    await student.save();
  } else {
    ({ tempPassword } = await resetUserPassword(student._id));
  }

  await sendNotification(student.email, "Password reset", `Your new temporary password: ${tempPassword}`);

  return success(res, { id: student._id.toString(), tempPassword, mustChangePassword: true }, "Student password reset");
});

/**
 * POST /api/students/:id/parents — link/create a parent for a student.
 * body: { name, email?, phone?, password?, occupation? }
 */
const createParentForStudent = asyncHandler(async (req, res) => {
  const student = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "student" });
  if (!student) throw new ApiError(404, "Student not found");

  const { name, email, phone, password, occupation } = req.body;
  // Plan: default password for every user is "123" (configurable via env).
  const tempPassword = password || DEFAULT_USER_PASSWORD;
  const parent = await User.create({
    name,
    email,
    phone: phone || "",
    role: "parent",
    schoolId: student.schoolId,
    campusId: student.campusId,
    childrenIds: [student._id],
    occupation: occupation || "",
    qrCode: generateUniqueQrString(),
    mustChangePassword: env.forcePasswordChangeOnCreate,
    password: tempPassword,
  });

  student.parentId = parent._id;
  await student.save();

  await sendNotification(parent.email, "Parent account created", `Temporary password: ${tempPassword}`);

  return success(res, { ...publicUser(parent), tempPassword }, "Parent linked to student", 201);
});

/**
 * POST /api/students/bulk-import
 * Principal/Admin bulk imports students via Excel/CSV parsed rows.
 */
const bulkImportStudents = asyncHandler(async (req, res) => {
  const rows = Array.isArray(req.body) ? req.body : (req.body.students || req.body.rows || []);
  const campusId = req.body.campusId || null;

  const result = await bulkImportStudentsService({
    actor: req.user,
    campusId,
    rows,
  });

  return success(
    res,
    result,
    `Bulk import complete: ${result.imported} students created, ${result.failed} failed`,
    201
  );
});

module.exports = {
  createStudent,
  bulkImportStudents,
  getStudents,
  studentsInClass,
  getStudentById,
  updateStudent,
  deleteStudent,
  createParentForStudent,
  resetStudentPassword,
  getStudentIdCard,
};
