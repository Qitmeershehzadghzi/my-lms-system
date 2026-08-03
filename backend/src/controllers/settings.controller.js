const School = require("../models/School.model");
const User = require("../models/User.model");
const { AcademicYear } = require("../models/AcademicYear.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { normalizeRole, toAdminPanelRole } = require("../utils/roleMap");

// settingsApi.getProfile()
const getProfile = asyncHandler(async (req, res) => {
  const school = await School.findById(req.user.schoolId);
  if (!school) throw new ApiError(404, "School not found");
  return success(res, school, "Profile fetched");
});

// settingsApi.updateProfile(patch)
// The admin-panel form sends `email`/`phone`; the DB stores contactEmail/contactPhone.
const updateProfile = asyncHandler(async (req, res) => {
  const patch = { ...req.body };
  if (patch.email !== undefined) {
    patch.contactEmail = patch.email;
    delete patch.email;
  }
  if (patch.phone !== undefined) {
    patch.contactPhone = patch.phone;
    delete patch.phone;
  }
  const school = await School.findByIdAndUpdate(req.user.schoolId, patch, { new: true });
  return success(res, school, "Profile updated");
});

// settingsApi.getAdmins() — includes superadmin; role shown in admin-panel Title Case
const getAdmins = asyncHandler(async (req, res) => {
  const admins = await User.find({
    schoolId: req.user.schoolId,
    role: { $in: ["admin", "principal", "superadmin"] },
  });
  const decorated = admins.map((u) => {
    const obj = u.toJSON ? u.toJSON() : u;
    obj.role = toAdminPanelRole(u.role);
    obj.addedAt = u.createdAt;
    return obj;
  });
  return success(res, decorated, "Admins fetched");
});

// settingsApi.addAdmin(payload)
const addAdmin = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  const admin = await User.create({
    name,
    email,
    password,
    role: normalizeRole(role),
    schoolId: req.user.schoolId,
  });
  return success(res, admin, "Admin added", 201);
});

// settingsApi.removeAdmin(id)
const removeAdmin = asyncHandler(async (req, res) => {
  await User.findOneAndDelete({ _id: req.params.id, schoolId: req.user.schoolId });
  return success(res, null, "Admin removed");
});

// settingsApi.getAcademicYears()
const getAcademicYears = asyncHandler(async (req, res) => {
  const years = await AcademicYear.find({ schoolId: req.user.schoolId }).sort({ startDate: -1 });
  return success(res, years, "Academic years fetched");
});

const createAcademicYear = asyncHandler(async (req, res) => {
  const year = await AcademicYear.create({ ...req.body, schoolId: req.user.schoolId });
  return success(res, year, "Academic year created", 201);
});

// settingsApi.setCurrentYear(id)
const setCurrentYear = asyncHandler(async (req, res) => {
  await AcademicYear.updateMany({ schoolId: req.user.schoolId }, { current: false });
  const year = await AcademicYear.findOneAndUpdate(
    { _id: req.params.id, schoolId: req.user.schoolId },
    { current: true },
    { new: true }
  );
  if (!year) throw new ApiError(404, "Academic year not found");
  return success(res, year, "Current academic year set");
});

module.exports = {
  getProfile,
  updateProfile,
  getAdmins,
  addAdmin,
  removeAdmin,
  getAcademicYears,
  createAcademicYear,
  setCurrentYear,
};
