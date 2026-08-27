const User = require("../models/User.model");
const School = require("../models/School");
const Campus = require("../models/Campus");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const env = require("../config/env");
const {
  publicUser,
  generateGRNumber,
  generateTemporaryPassword,
  buildIdCardData,
  resetUserPassword,
  softDeleteUser,
  DEFAULT_USER_PASSWORD,
} = require("../services/user.service");
const { generateUniqueQrString } = require("../services/qr.service");
const { sendNotification } = require("../services/notification.service");
const escapeRegex = require("../utils/escapeRegex");

/** Enriches a principal with its campus assignment (batch-friendly). */
const campusView = (c) => ({
  id: c._id.toString(),
  name: c.name,
  location: c.location,
  campusNo: c.campusNo,
});

const principalRow = (p, campusMap = new Map()) => {
  const base = publicUser(p);
  const campus = p.campusId ? campusMap.get(p.campusId.toString()) : null;
  return { ...base, campus: campus ? campusView(campus) : null };
};

/** Loads all campuses referenced by a principal list in ONE query. */
const loadCampusMap = async (principals) => {
  const ids = [...new Set(principals.map((p) => p.campusId && p.campusId.toString()).filter(Boolean))];
  if (!ids.length) return new Map();
  const campuses = await Campus.find({ _id: { $in: ids } }).select("name location campusNo");
  return new Map(campuses.map((c) => [c._id.toString(), c]));
};

/**
 * Resolves the target school for a principal-creation request:
 * - /schools/:schoolId/principals → the :schoolId param (scoped to the actor)
 * - /principals → the actor's school (admin) or body.schoolId (superadmin)
 */
const resolveTargetSchool = async (req) => {
  let school;
  if (req.params.schoolId) {
    school = await School.findById(req.params.schoolId);
    if (school && req.user.role !== "superadmin" && school._id.toString() !== req.user.schoolId) {
      throw new ApiError(403, "Access denied — school is outside your scope");
    }
  } else {
    const schoolId = req.user.role === "superadmin" ? req.body.schoolId : req.user.schoolId;
    if (!schoolId) throw new ApiError(400, "schoolId is required (create the school first)");
    school = await School.findById(schoolId);
  }
  if (!school) throw new ApiError(404, "School not found");
  return school;
};

/**
 * POST /schools/:schoolId/principals | POST /api/principals
 * Creates a Principal for exactly one campus. Generates GR number, QR code,
 * ID-card data and a secure temporary password.
 */
const createPrincipal = asyncHandler(async (req, res) => {
  const school = await resolveTargetSchool(req);

  const campus = await Campus.findOne({ _id: req.body.campusId, schoolId: school._id });
  if (!campus) throw new ApiError(404, "Campus not found in this school");

  const existingPrincipal = await User.findOne({ campusId: campus._id, role: "principal", deletedAt: null });
  if (existingPrincipal) {
    throw new ApiError(400, "This campus already has a principal. Only 1 principal is allowed per campus.");
  }

  const { name, email, password, phone, department, designation } = req.body;
  // Custom or default password
  const userPassword = (password && password.trim()) ? password.trim() : DEFAULT_USER_PASSWORD;
  const mustChange = Boolean(password && password.trim()) ? false : env.forcePasswordChangeOnCreate;

  const principal = await User.create({
    name,
    email,
    password: userPassword,
    role: "principal",
    schoolId: school._id,
    campusId: campus._id,
    phone: phone || "",
    department: department || "",
    designation: designation || "Principal",
    grNumber: await generateGRNumber(school, campus),
    qrCode: generateUniqueQrString(),
    mustChangePassword: mustChange,
  });

  await sendNotification(principal.email, "Principal account created", `GR: ${principal.grNumber} | Temporary password: ${userPassword}`);

  const campusMap = await loadCampusMap([principal]);
  return success(
    res,
    {
      ...principalRow(principal, campusMap),
      idCard: buildIdCardData(principal, school, campus),
      tempPassword: userPassword,
    },
    "Principal created",
    201
  );
});

/**
 * GET /api/principals?campusId=&status=&search=
 */
const getPrincipals = asyncHandler(async (req, res) => {
  const { campusId, status, search } = req.query;
  const filter = { ...req.tenantFilter, role: "principal" };
  if (campusId) filter.campusId = campusId;
  if (status) filter.isActive = status === "active";
  if (search) {
    filter.$or = [
      { name: { $regex: escapeRegex(search), $options: "i" } },
      { email: { $regex: escapeRegex(search), $options: "i" } },
      { grNumber: { $regex: escapeRegex(search), $options: "i" } },
    ];
  }

  const principals = await User.find(filter).sort({ createdAt: -1 });
  const campusMap = await loadCampusMap(principals);
  const rows = principals.map((p) => principalRow(p, campusMap));
  return success(res, rows, "Principals fetched");
});

/**
 * GET /api/principals/:id — details + campus assignment.
 */
const getPrincipalById = asyncHandler(async (req, res) => {
  const principal = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "principal" });
  if (!principal) throw new ApiError(404, "Principal not found");
  const campusMap = await loadCampusMap([principal]);
  return success(res, principalRow(principal, campusMap), "Principal fetched");
});

/**
 * PUT /api/principals/:id
 */
const updatePrincipal = asyncHandler(async (req, res) => {
  const principal = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "principal" });
  if (!principal) throw new ApiError(404, "Principal not found");

  const allowed = ["name", "email", "phone", "department", "designation"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) principal[key] = req.body[key];
  }

  // Campus transfer (exactly one campus per principal) → regenerate GR.
  if (req.body.campusId !== undefined && req.body.campusId !== principal.campusId?.toString()) {
    const campus = await Campus.findOne({ _id: req.body.campusId, schoolId: principal.schoolId });
    if (!campus) throw new ApiError(404, "Campus not found in this school");
    const school = await School.findById(principal.schoolId);
    principal.campusId = campus._id;
    principal.grNumber = await generateGRNumber(school, campus);
  }

  await principal.save();
  const campusMap = await loadCampusMap([principal]);
  return success(res, principalRow(principal, campusMap), "Principal updated");
});

/**
 * DELETE /api/principals/:id — soft delete (record is hidden, not destroyed).
 */
const deletePrincipal = asyncHandler(async (req, res) => {
  const principal = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "principal" });
  if (!principal) throw new ApiError(404, "Principal not found");
  await softDeleteUser(principal);
  return success(res, { id: principal._id.toString(), deleted: true }, "Principal deleted");
});

/**
 * PUT /api/principals/:id/status — suspend / activate.
 */
const setPrincipalStatus = asyncHandler(async (req, res) => {
  const principal = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "principal" });
  if (!principal) throw new ApiError(404, "Principal not found");
  principal.isActive = req.body.status === "active";
  await principal.save();
  const campusMap = await loadCampusMap([principal]);
  return success(res, principalRow(principal, campusMap), `Principal ${req.body.status === "active" ? "activated" : "suspended"}`);
});

/**
 * PUT /api/principals/:id/reset-password
 * Generates a secure temporary password (or uses the provided one) and forces
 * a change on next login.
 */
const resetPrincipalPassword = asyncHandler(async (req, res) => {
  const principal = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "principal" });
  if (!principal) throw new ApiError(404, "Principal not found");

  let tempPassword;
  if (req.body.password) {
    tempPassword = req.body.password;
    principal.password = tempPassword;
    principal.mustChangePassword = true;
    await principal.save();
  } else {
    ({ tempPassword } = await resetUserPassword(principal._id));
  }

  await sendNotification(principal.email, "Password reset", `Your new temporary password: ${tempPassword}`);

  return success(res, { id: principal._id.toString(), tempPassword, mustChangePassword: true }, "Principal password reset");
});

/**
 * GET /api/principals/:id/id-card — printable ID-card payload.
 */
const getPrincipalIdCard = asyncHandler(async (req, res) => {
  const principal = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "principal" });
  if (!principal) throw new ApiError(404, "Principal not found");
  const [school, campus] = await Promise.all([
    principal.schoolId ? School.findById(principal.schoolId) : null,
    principal.campusId ? Campus.findById(principal.campusId) : null,
  ]);
  return success(res, buildIdCardData(principal, school, campus), "Principal ID card");
});

module.exports = {
  createPrincipal,
  getPrincipals,
  getPrincipalById,
  updatePrincipal,
  deletePrincipal,
  setPrincipalStatus,
  resetPrincipalPassword,
  getPrincipalIdCard,
};
