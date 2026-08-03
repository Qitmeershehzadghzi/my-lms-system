const User = require("../models/User.model");
const Class = require("../models/Class.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { generateUniqueQrString, generateQrImage } = require("../services/qr.service");
const { normalizeRole } = require("../utils/roleMap");

// @route POST /api/users  (admin/principal — create student/teacher/parent/staff)
const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, classId, parentId, subject, position, department, phone } = req.body;
  const canonicalRole = normalizeRole(role);

  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, "A user with this email already exists");

  const qrCode = generateUniqueQrString();

  const user = await User.create({
    name,
    email,
    password,
    role: canonicalRole,
    schoolId: req.user.schoolId,
    classId: canonicalRole === "student" ? classId : undefined,
    parentId: canonicalRole === "student" ? parentId : undefined,
    subject: canonicalRole === "teacher" ? subject : undefined,
    position: canonicalRole === "staff" ? position : undefined,
    department: canonicalRole === "staff" ? department : undefined,
    phone,
    qrCode,
  });

  if (canonicalRole === "student" && classId) {
    await Class.findByIdAndUpdate(classId, { $addToSet: { studentIds: user._id } });
  }
  if (canonicalRole === "student" && parentId) {
    await User.findByIdAndUpdate(parentId, { $addToSet: { childIds: user._id } });
  }

  return success(res, user, "User created", 201);
});

// @route GET /api/students | /api/teachers | /api/staff etc — role passed via query or route
// Always scoped to the requesting user's school (multi-tenancy boundary)
const getUsers = asyncHandler(async (req, res) => {
  const { role, classId, search } = req.query;
  const filter = { schoolId: req.user.schoolId };
  if (role) filter.role = normalizeRole(role);
  if (classId) filter.classId = classId;
  if (search) filter.name = { $regex: search, $options: "i" };

  const users = await User.find(filter).sort({ createdAt: -1 });
  return success(res, users, "Users fetched");
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!user) throw new ApiError(404, "User not found");
  return success(res, user, "User fetched");
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    req.body,
    { new: true }
  );
  if (!user) throw new ApiError(404, "User not found");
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
const usersInClass = asyncHandler(async (req, res) => {
  const { classId } = req.params;
  const { role } = req.query;
  const filter = { schoolId: req.user.schoolId, classId };
  if (role) filter.role = normalizeRole(role);
  const users = await User.find(filter);
  return success(res, users, "Users in class fetched");
});

// @route GET /api/parents/:id/children  (parentApi.childrenOf)
const childrenOf = asyncHandler(async (req, res) => {
  const parent = await User.findOne({ _id: req.params.id, schoolId: req.user.schoolId }).populate("childIds");
  if (!parent) throw new ApiError(404, "Parent not found");
  return success(res, parent.childIds, "Children fetched");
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
