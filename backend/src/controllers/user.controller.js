const User = require("../models/User.model");
const Class = require("../models/Class.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { generateUniqueQrString, generateQrImage } = require("../services/qr.service");
const { normalizeRole } = require("../utils/roleMap");

// Admin-panel forms never ask for a password, so fall back to a sensible default
// (the portal should force a password reset on first login).
const DEFAULT_PASSWORD = "password123";

// @route POST /api/users  (admin/principal — create student/teacher/parent/staff)
const createUser = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    classId,
    parentId,
    subject,
    position,
    department,
    phone,
    rollNo,
    guardian,
    occupation,
    employeeNo,
    employeeId,
    classIds,
    status,
  } = req.body;
  const canonicalRole = normalizeRole(role);

  // Guard against `email` being absent/undefined — Mongoose would otherwise ignore
  // the field and match an arbitrary document, producing a false 409.
  const existing = email ? await User.findOne({ email }) : null;
  if (existing) throw new ApiError(409, "A user with this email already exists");

  const qrCode = generateUniqueQrString();

  const user = await User.create({
    name,
    email,
    password: password || DEFAULT_PASSWORD,
    role: canonicalRole,
    schoolId: req.user.schoolId,
    classId: canonicalRole === "student" ? classId : undefined,
    parentId: canonicalRole === "student" ? parentId : undefined,
    rollNo: canonicalRole === "student" ? rollNo : undefined,
    guardian: canonicalRole === "student" ? guardian : undefined,
    subject: canonicalRole === "teacher" ? subject : undefined,
    classIds: canonicalRole === "teacher" ? classIds : undefined,
    employeeId: canonicalRole === "teacher" ? employeeNo || employeeId : undefined,
    occupation: canonicalRole === "parent" ? occupation : undefined,
    position: canonicalRole === "staff" ? position : undefined,
    department: canonicalRole === "staff" ? department : undefined,
    phone,
    status: status || "active",
    isActive: status ? status === "active" : true,
    qrCode,
  });

  if (canonicalRole === "student" && classId) {
    await Class.findByIdAndUpdate(classId, { $addToSet: { studentIds: user._id } });
  }
  if (canonicalRole === "student" && parentId) {
    await User.findByIdAndUpdate(parentId, { $addToSet: { childIds: user._id } });
  }
  if (canonicalRole === "teacher" && Array.isArray(classIds) && classIds.length) {
    await Class.updateMany({ _id: { $in: classIds } }, { $addToSet: { teacherIds: user._id } });
  }

  return success(res, user, "User created", 201);
});

// @route GET /api/students | /api/teachers | /api/parents | /api/staff etc — role passed via query or route
// Always scoped to the requesting user's school (multi-tenancy boundary)
// Decorates each user with the extra fields the admin-panel tables expect.
const getUsers = asyncHandler(async (req, res) => {
  const { role, classId, status, search } = req.query;
  const filter = { schoolId: req.user.schoolId };
  if (role) filter.role = normalizeRole(role);
  if (classId) filter.classId = classId;
  if (status && status !== "all") filter.status = status;
  if (search) filter.name = { $regex: search, $options: "i" };

  const users = await User.find(filter).sort({ createdAt: -1 });
  const decorated = await decorateUsers(users, req.user.schoolId);
  return success(res, decorated, "Users fetched");
});

// Adds the admin-panel mock shapes on top of the raw user records:
// students -> className, parentName; teachers -> classNames; parents -> children
const decorateUsers = async (users, schoolId) => {
  const classes = await Class.find({ schoolId });
  const classById = new Map(classes.map((c) => [c._id.toString(), c.name]));

  const parentIds = users.filter((u) => u.role === "student" && u.parentId).map((u) => u.parentId);
  const parents = parentIds.length ? await User.find({ _id: { $in: parentIds } }).select("name") : [];
  const parentName = new Map(parents.map((p) => [p._id.toString(), p.name]));

  const allChildIds = [
    ...new Set(users.filter((u) => u.role === "parent").flatMap((u) => u.childIds || [])),
  ];
  const childUsers = allChildIds.length
    ? await User.find({ _id: { $in: allChildIds } }).select("name rollNo classId")
    : [];
  const childById = new Map(childUsers.map((c) => [c._id.toString(), c]));

  return users.map((u) => {
    const obj = u.toJSON ? u.toJSON() : u;
    if (u.role === "student") {
      obj.className = classById.get(String(u.classId)) ?? "Unassigned";
      obj.parentName = parentName.get(String(u.parentId)) ?? u.guardian;
    }
    if (u.role === "teacher") {
      obj.classNames = (u.classIds || []).map((id) => classById.get(String(id)) ?? "—");
    }
    if (u.role === "parent") {
      obj.children = (u.childIds || []).map((childId) => {
        const child = childById.get(String(childId));
        return {
          id: String(childId),
          name: child?.name ?? "—",
          rollNo: child?.rollNo ?? "",
          className: child ? String(child.classId ?? "") : "", // class id — matches admin-panel mock
        };
      });
    }
    return obj;
  });
};

// @route GET /api/parents/:id/children  (parentApi.childrenOf + admin parent children links)
const childrenOf = asyncHandler(async (req, res) => {
  const parent = await User.findOne({ _id: req.params.id, schoolId: req.user.schoolId }).populate(
    "childIds",
    "name rollNo classId"
  );
  if (!parent) throw new ApiError(404, "Parent not found");
  return success(res, parent.childIds, "Children fetched");
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!user) throw new ApiError(404, "User not found");
  return success(res, user, "User fetched");
});

const updateUser = asyncHandler(async (req, res) => {
  const patch = { ...req.body };
  // Route-specific role is authoritative. A generic update must not escalate a user
  // or move it outside the requesting school.
  delete patch.role;
  delete patch.schoolId;
  // Admin-panel teacher form uses `employeeNo`; DB stores `employeeId`
  if (patch.employeeNo !== undefined) {
    patch.employeeId = patch.employeeNo;
    delete patch.employeeNo;
  }
  // Keep `isActive` in sync with the admin-panel `status` toggle (login checks isActive)
  if (patch.status !== undefined) patch.isActive = patch.status === "active";
  const user = await User.findOne({ _id: req.params.id, schoolId: req.user.schoolId }).select("+password");
  if (!user) throw new ApiError(404, "User not found");
  if (patch.password !== undefined && (typeof patch.password !== "string" || patch.password.length < 8)) {
    throw new ApiError(400, "Password must be at least 8 characters long");
  }
  Object.assign(user, patch);
  await user.save(); // preserves password hashing when an admin resets a password

  // Keep class assignments in sync for teachers
  if (user.role === "teacher" && Array.isArray(patch.classIds) && patch.classIds.length) {
    await Class.updateMany({ _id: { $in: patch.classIds } }, { $addToSet: { teacherIds: user._id } });
  }

  return success(res, user, "User updated");
});

const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findOneAndDelete({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!user) throw new ApiError(404, "User not found");
  return success(res, null, "User deleted");
});

const getUserQrImage = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!user || !user.qrCode) throw new ApiError(404, "User or QR code not found");
  const qrImage = await generateQrImage(user.qrCode);
  return success(res, { qrImage }, "QR image generated");
});

// @route GET /api/students/in-class/:classId  |  /api/teachers/for-class/:classId
// Teachers are linked to classes via the `classIds` array, everyone else via `classId`.
const usersInClass = asyncHandler(async (req, res) => {
  const { classId } = req.params;
  const { role } = req.query;
  const canonical = role ? normalizeRole(role) : null;
  const filter = { schoolId: req.user.schoolId };
  if (canonical === "teacher") filter.classIds = classId;
  else {
    filter.classId = classId;
    if (canonical) filter.role = canonical;
  }
  const users = await User.find(filter);
  return success(res, users, "Users in class fetched");
});

module.exports = {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  getUserQrImage,
  usersInClass,
  childrenOf,
};
