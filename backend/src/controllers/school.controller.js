const mongoose = require("mongoose");
const User = require("../models/User.model");
const School = require("../models/School");
const Campus = require("../models/Campus");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { createSchoolWithCode, nextCampusNumber } = require("../services/user.service");
const { generateAiShortCode } = require("../services/ai.service");
const { issueTokenPair } = require("../services/auth.service");
const { sendNotification } = require("../services/notification.service");

/** Compact serializers used by school + auth responses. */
const schoolView = (s) => ({
  id: s._id.toString(),
  name: s.name,
  code: s.code,
  address: s.address,
  city: s.city,
  contactEmail: s.contactEmail,
  contactPhone: s.contactPhone,
  tagline: s.tagline,
  logoUrl: s.logoUrl,
  isActive: s.isActive,
});

const campusView = (c) => ({
  id: c._id.toString(),
  name: c.name,
  location: c.location,
  campusNo: c.campusNo,
  isActive: c.isActive,
});

/**
 * Loads a school by id, enforcing tenant scope:
 * - superadmin: any school (or scoped by x-tenant-school-id header / query)
 * - admin: only their own school (id must match the JWT schoolId)
 */
const findScopedSchool = async (req) => {
  let paramId = req.params.schoolId;
  const headerSchool = req.headers["x-tenant-school-id"] || req.query?.schoolId;

  if (
    !paramId ||
    paramId === "mine" ||
    paramId === "undefined" ||
    paramId === "null" ||
    paramId === "[object Object]" ||
    String(paramId).includes("[object")
  ) {
    if (headerSchool && mongoose.Types.ObjectId.isValid(headerSchool)) {
      paramId = headerSchool.toString();
    } else if (req.user?.role !== "superadmin") {
      const actor = await User.findById(req.user?.id || req.user?._id);
      if (actor?.schoolId) paramId = actor.schoolId.toString();
    } else if (req.user?.role === "superadmin") {
      const firstSchool = await School.findOne().sort({ createdAt: 1 });
      if (firstSchool) paramId = firstSchool._id.toString();
    }
  }

  if (!paramId || paramId === "mine" || !mongoose.Types.ObjectId.isValid(paramId)) return null;

  const school = await School.findById(paramId);
  if (!school) return null;
  if (req.user?.role !== "superadmin") {
    const actor = await User.findById(req.user?.id || req.user?._id);
    if (!actor || !actor.schoolId || actor.schoolId.toString() !== school._id.toString()) return null;
  }
  return school;
};

/**
 * GET /api/schools/suggest-code?name=...
 */
const suggestCode = asyncHandler(async (req, res) => {
  const { name } = req.query;
  if (!name) throw new ApiError(400, "name query param is required");
  const code = await generateAiShortCode(name);
  return success(res, { name, code }, "School code suggestion");
});

/**
 * POST /api/schools
 */
const createSchool = asyncHandler(async (req, res) => {
  const { name, address, city, contactEmail, contactPhone, tagline, logoUrl } = req.body;
  if (!name) throw new ApiError(400, "name is required");

  let actor = null;
  if (req.user.role === "admin") {
    actor = await User.findById(req.user.id);
    if (actor.schoolId) throw new ApiError(400, "This admin already owns a school");
  }

  const school = await createSchoolWithCode({
    name,
    address: address || "",
    city: city || "",
    contactEmail,
    contactPhone: contactPhone || "",
    tagline: tagline || "",
    logoUrl: logoUrl || "",
  });

  const campus = await Campus.create({
    schoolId: school._id,
    name: "Main Campus",
    location: city || "",
    campusNo: 1,
  });

  if (actor) {
    actor.schoolId = school._id;
    actor.campusId = campus._id;
    await actor.save();
  }

  const payload = { school: schoolView(school), campus: campusView(campus) };
  if (actor) {
    const tokens = await issueTokenPair(actor);
    payload.accessToken = tokens.accessToken;
    payload.refreshToken = tokens.refreshToken;
    await sendNotification(actor.email, "School created", `Your school "${name}" (${school.code}) is ready.`);
  }

  return success(res, payload, "School created", 201);
});

/**
 * GET /api/schools
 */
const getSchools = asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role !== "superadmin") {
    const actor = await User.findById(req.user.id);
    filter = actor?.schoolId ? { _id: actor.schoolId } : { _id: null };
  }
  const schools = await School.find(filter).sort({ createdAt: -1 });
  return success(res, schools.map(schoolView), "Schools fetched");
});

/**
 * GET /api/schools/:schoolId
 */
const getSchoolById = asyncHandler(async (req, res) => {
  const school = await findScopedSchool(req);
  if (!school) throw new ApiError(404, "School not found");
  return success(res, schoolView(school), "School fetched");
});

/**
 * PUT /api/schools/:schoolId
 */
const updateSchool = asyncHandler(async (req, res) => {
  const school = await findScopedSchool(req);
  if (!school) throw new ApiError(404, "School not found");

  const allowed = ["name", "address", "city", "contactEmail", "contactPhone", "tagline", "logoUrl", "isActive"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) school[key] = req.body[key];
  }
  await school.save();
  return success(res, schoolView(school), "School updated");
});

/**
 * POST /api/schools/:schoolId/campuses
 */
const createCampus = asyncHandler(async (req, res) => {
  const school = await findScopedSchool(req);
  if (!school) throw new ApiError(404, "School not found");

  const campusNo = await nextCampusNumber(school._id);
  const campus = await Campus.create({
    schoolId: school._id,
    name: req.body.name,
    location: req.body.location || "",
    campusNo,
  });

  return success(res, campusView(campus), "Campus created", 201);
});

/**
 * GET /api/schools/:schoolId/campuses
 */
const getCampuses = asyncHandler(async (req, res) => {
  const school = await findScopedSchool(req);
  if (!school) {
    if (req.user.role === "superadmin") {
      const campuses = await Campus.find({}).sort({ campusNo: 1 });
      return success(res, campuses.map(campusView), "Campuses fetched");
    }
    throw new ApiError(404, "School not found");
  }

  const campuses = await Campus.find({ schoolId: school._id }).sort({ campusNo: 1 });
  return success(res, campuses.map(campusView), "Campuses fetched");
});

/**
 * PUT /api/schools/:schoolId/campuses/:campusId
 */
const updateCampus = asyncHandler(async (req, res) => {
  const school = await findScopedSchool(req);
  if (!school) throw new ApiError(404, "School not found");

  const campus = await Campus.findOne({ _id: req.params.campusId, schoolId: school._id });
  if (!campus) throw new ApiError(404, "Campus not found");

  const allowed = ["name", "location", "isActive"];
  for (const key of allowed) {
    if (req.body[key] !== undefined) campus[key] = req.body[key];
  }
  await campus.save();
  return success(res, campusView(campus), "Campus updated");
});

/**
 * GET /api/schools/bank-details
 */
const getBankDetails = asyncHandler(async (req, res) => {
  const school = await findScopedSchool(req);
  if (!school) throw new ApiError(404, "School not found");
  return success(res, school.bankDetails || {}, "Bank details fetched");
});

/**
 * PUT /api/schools/bank-details
 */
const updateBankDetails = asyncHandler(async (req, res) => {
  const school = await findScopedSchool(req);
  if (!school) throw new ApiError(404, "School not found");

  const fields = [
    "bankName",
    "accountTitle",
    "accountNumber",
    "iban",
    "raastId",
    "jazzcashNumber",
    "easypaisaNumber",
    "instructions",
    "qrCodeUrl",
  ];

  school.bankDetails = school.bankDetails || {};
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      school.bankDetails[field] = String(req.body[field] || "").trim();
    }
  }

  await school.save();
  return success(res, school.bankDetails, "Bank & payment settings updated successfully");
});

module.exports = {
  schoolView,
  campusView,
  suggestCode,
  createSchool,
  getSchools,
  getSchoolById,
  updateSchool,
  createCampus,
  getCampuses,
  updateCampus,
  getBankDetails,
  updateBankDetails,
};
