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
  resolveCampusForActor,
  resetUserPassword,
  softDeleteUser,
  buildIdCardData,
  DEFAULT_USER_PASSWORD,
} = require("../services/user.service");
const { generateUniqueQrString } = require("../services/qr.service");
const { sendNotification } = require("../services/notification.service");
const escapeRegex = require("../utils/escapeRegex");

/** Enriches a parent with linked children details. */
const parentRow = async (p) => {
  const base = publicUser(p);
  const children = p.childrenIds?.length
    ? await User.find({ _id: { $in: p.childrenIds }, schoolId: p.schoolId }).select("name grNumber classId isActive")
    : [];

  return {
    ...base,
    children: children.map((c) => ({
      id: c._id.toString(),
      name: c.name,
      grNumber: c.grNumber || "",
      classId: c.classId ? c.classId.toString() : null,
      isActive: c.isActive,
    })),
  };
};

/**
 * GET /api/parents?search=
 */
const getParents = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = { ...req.tenantFilter, role: "parent" };
  if (search) {
    filter.$or = [
      { name: { $regex: escapeRegex(search), $options: "i" } },
      { email: { $regex: escapeRegex(search), $options: "i" } },
    ];
  }
  const parents = await User.find(filter).sort({ createdAt: -1 });
  const rows = await Promise.all(parents.map(parentRow));
  return success(res, rows, "Parents fetched");
});

/**
 * GET /api/parents/:id — parents may only read their own record.
 */
const getParent = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  if (req.user.role === "parent" && targetId !== req.user.id) {
    throw new ApiError(403, "You can only view your own record");
  }
  const parent = await User.findOne({ _id: targetId, ...req.tenantFilter, role: "parent" });
  if (!parent) throw new ApiError(404, "Parent not found");
  return success(res, await parentRow(parent), "Parent fetched");
});

/**
 * GET /api/parents/:id/children — used by the parent portal.
 * Parents can only list their OWN children.
 */
const childrenOf = asyncHandler(async (req, res) => {
  if (req.user.role === "parent" && req.params.id !== req.user.id) {
    throw new ApiError(403, "You can only view your own children");
  }
  const parent = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "parent" });
  if (!parent) throw new ApiError(404, "Parent not found");
  const row = await parentRow(parent);
  return success(res, row.children, "Children fetched");
});

/**
 * POST /api/parents — create a parent (admin/principal).
 * body: { name, email?, phone?, occupation?, campusId? }
 */
const createParent = asyncHandler(async (req, res) => {
  const { name, email, phone, password, occupation, campusId } = req.body;
  if (!name) throw new ApiError(400, "name is required");

  const campus = req.user.role === "principal"
    ? await resolveCampusForActor(req.user, null, { forceOwn: true })
    : await resolveCampusForActor(req.user, campusId);

  const existing =
    (email && (await User.findOne({ schoolId: req.user.schoolId, email, role: "parent" }))) ||
    (phone && (await User.findOne({ schoolId: req.user.schoolId, phone, role: "parent" })));
  if (existing) throw new ApiError(409, "A parent with this email or phone already exists");

  // Custom or default password
  const userPassword = (password && password.trim()) ? password.trim() : DEFAULT_USER_PASSWORD;
  const mustChange = Boolean(password && password.trim()) ? false : env.forcePasswordChangeOnCreate;
  const parent = await User.create({
    name,
    email,
    phone: phone || "",
    occupation: occupation || "",
    role: "parent",
    schoolId: req.user.schoolId,
    campusId: campus ? campus._id : null,
    qrCode: generateUniqueQrString(),
    mustChangePassword: mustChange,
    password: userPassword,
  });

  await sendNotification(parent.email, "Parent account created", `Temporary password: ${userPassword}`);

  return success(res, { ...(await parentRow(parent)), tempPassword: userPassword }, "Parent created", 201);
});

/**
 * PUT /api/parents/:id
 */
const updateParent = asyncHandler(async (req, res) => {
  const parent = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "parent" });
  if (!parent) throw new ApiError(404, "Parent not found");

  if (req.body.name) parent.name = req.body.name;
  if (req.body.email !== undefined) parent.email = req.body.email;
  if (req.body.phone !== undefined) parent.phone = req.body.phone;
  if (req.body.occupation !== undefined) parent.occupation = req.body.occupation;
  if (req.body.status !== undefined) parent.isActive = req.body.status === "active";
  if (Array.isArray(req.body.childrenIds)) parent.childrenIds = req.body.childrenIds;
  await parent.save();

  return success(res, await parentRow(parent), "Parent updated");
});

/**
 * DELETE /api/parents/:id
 */
const deleteParent = asyncHandler(async (req, res) => {
  const parent = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "parent" });
  if (!parent) throw new ApiError(404, "Parent not found");
  await softDeleteUser(parent);

  // Unlink children.
  await User.updateMany(
    { schoolId: req.user.schoolId, role: "student", parentId: parent._id },
    { $set: { parentId: null } }
  );
  return success(res, { id: parent._id.toString(), deleted: true }, "Parent deleted");
});

/**
 * GET /api/parents/:id/id-card — printable ID-card payload (optional module).
 * Parents may only fetch their OWN card.
 */
const getParentIdCard = asyncHandler(async (req, res) => {
  if (req.user.role === "parent" && req.params.id !== req.user.id) {
    throw new ApiError(403, "You can only view your own record");
  }
  const parent = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "parent" });
  if (!parent) throw new ApiError(404, "Parent not found");
  const [school, campus] = await Promise.all([
    parent.schoolId ? School.findById(parent.schoolId) : null,
    parent.campusId ? Campus.findById(parent.campusId) : null,
  ]);
  return success(res, buildIdCardData(parent, school, campus), "Parent ID card");
});

/**
 * PUT /api/parents/:id/reset-password
 */
const resetParentPassword = asyncHandler(async (req, res) => {
  const parent = await User.findOne({ _id: req.params.id, ...req.tenantFilter, role: "parent" });
  if (!parent) throw new ApiError(404, "Parent not found");

  let tempPassword;
  let mustChange = false;
  if (req.body.password && req.body.password.trim()) {
    tempPassword = req.body.password.trim();
    parent.password = tempPassword;
    parent.mustChangePassword = false;
    mustChange = false;
    await parent.save();
  } else {
    ({ tempPassword } = await resetUserPassword(parent._id));
    mustChange = true;
  }

  await sendNotification(parent.email, "Password reset", `Your new password: ${tempPassword}`);

  return success(res, { id: parent._id.toString(), tempPassword, mustChangePassword: mustChange }, "Parent password reset");
});

module.exports = {
  getParents,
  getParent,
  childrenOf,
  createParent,
  updateParent,
  deleteParent,
  resetParentPassword,
  getParentIdCard,
};
