const User = require("../models/User.model");
const School = require("../models/School");
const Campus = require("../models/Campus");
const SchoolRequest = require("../models/SchoolRequest");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { createSchoolWithCode } = require("../services/user.service");
const { sendNotification } = require("../services/notification.service");

/** Compact serialiser used by the admin panel. */
const requestView = (r) => ({
  id: r._id.toString(),
  schoolName: r.schoolName,
  city: r.city || "",
  address: r.address || "",
  contactEmail: r.contactEmail || "",
  contactPhone: r.contactPhone || "",
  tagline: r.tagline || "",
  status: r.status,
  requestedBy: r.requestedBy ? r.requestedBy.toString() : null,
  requestedByName: r.requestedByName || "",
  requestedByEmail: r.requestedByEmail || "",
  decidedAt: r.decidedAt || null,
  rejectReason: r.rejectReason || "",
  schoolId: r.schoolId ? r.schoolId.toString() : null,
  createdAt: r.createdAt,
});

/**
 * POST /api/school-requests — an approved Admin (without a school yet) submits
 * a school-creation request. The actual School is created only after the
 * Super Admin approves.
 */
const createSchoolRequest = asyncHandler(async (req, res) => {
  const { schoolName, city, address, contactEmail, contactPhone, tagline } = req.body;
  const admin = await User.findById(req.user.id);
  if (!admin) throw new ApiError(404, "Account not found");
  if (admin.role !== "admin") throw new ApiError(403, "Only school admins can request a school");
  if (admin.schoolId) {
    throw new ApiError(400, "Your account is already linked to a school");
  }

  const open = await SchoolRequest.findOne({
    requestedBy: admin._id,
    status: "pending",
  });
  if (open) throw new ApiError(409, "You already have a school request awaiting approval");

  const request = await SchoolRequest.create({
    schoolName,
    city: city || "",
    address: address || "",
    contactEmail: contactEmail || admin.email,
    contactPhone: contactPhone || "",
    tagline: tagline || "",
    requestedBy: admin._id,
  });

  // Best-effort — never fail the request because email delivery failed.
  await sendNotification(
    admin.email,
    "School request submitted",
    `Your request for "${schoolName}" is awaiting platform approval.`
  ).catch(() => {});

  return success(res, requestView(request), "School request submitted — awaiting approval", 201);
});

/**
 * GET /api/school-requests/mine — the signed-in admin's latest request.
 */
const getMySchoolRequest = asyncHandler(async (req, res) => {
  const request = await SchoolRequest.findOne({ requestedBy: req.user.id }).sort({ createdAt: -1 });
  return success(res, request ? requestView(request) : null, "School request fetched");
});

/**
 * GET /api/school-requests?status=pending — SuperAdmin list of requests.
 */
const getSchoolRequests = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && ["pending", "approved", "rejected"].includes(status)) filter.status = status;

  const requests = await SchoolRequest.find(filter)
    .populate("requestedBy", "name email")
    .sort({ createdAt: 1 });

  const rows = requests.map((r) =>
    requestView({
      ...r.toObject(),
      requestedByName: r.requestedBy?.name || "",
      requestedByEmail: r.requestedBy?.email || "",
    })
  );
  return success(res, rows, "School requests fetched");
});

/**
 * POST /api/school-requests/:id/approve — SuperAdmin approves. This creates
 * the actual School (AI code + first campus), links the admin, and notifies
 * them to sign in again with school-scoped tokens.
 */
const approveSchoolRequest = asyncHandler(async (req, res) => {
  // Cheap early checks (fast fail before claiming). The authoritative guard
  // is re-run inside the try after the atomic claim.
  const pre = await SchoolRequest.findById(req.params.id);
  if (!pre) throw new ApiError(404, "School request not found");
  if (pre.status !== "pending") throw new ApiError(400, `This request was already ${pre.status}`);

  const preAdmin = await User.findById(pre.requestedBy);
  if (!preAdmin) throw new ApiError(404, "Requesting admin no longer exists");
  if (preAdmin.schoolId) throw new ApiError(400, "This admin is already linked to a school");

  // Atomically claim the request so two concurrent approvals can never both
  // create a school (double-click, two tabs, retries).
  const request = await SchoolRequest.findOneAndUpdate(
    { _id: req.params.id, status: "pending" },
    { $set: { status: "approved", decidedAt: new Date(), decidedBy: req.user.id } },
    { new: true }
  );
  if (!request) {
    const existing = await SchoolRequest.findById(req.params.id);
    if (!existing) throw new ApiError(404, "School request not found");
    throw new ApiError(400, `This request was already ${existing.status}`);
  }

  let school = null;
  let campus = null;
  try {
    // Re-check the admin after the claim — they may have been linked between
    // the early check and the claim. Any throw here triggers a clean rollback.
    const admin = await User.findById(request.requestedBy);
    if (!admin) throw new ApiError(404, "Requesting admin no longer exists");
    if (admin.schoolId) throw new ApiError(400, "This admin is already linked to a school");

    // Create the school with the requested details (code allocated race-safe).
    school = await createSchoolWithCode({
      name: request.schoolName,
      address: request.address || "",
      city: request.city || "",
      contactEmail: request.contactEmail || admin.email,
      contactPhone: request.contactPhone || "",
      tagline: request.tagline || "",
    });

    campus = await Campus.create({
      schoolId: school._id,
      name: "Main Campus",
      location: request.city || "",
      campusNo: 1,
    });

    admin.schoolId = school._id;
    admin.campusId = campus._id;
    await admin.save();

    request.schoolId = school._id;
    await request.save();

    // Best-effort — an email failure must never roll back a successful
    // approval (dev mode has no SMTP configured).
    await sendNotification(
      admin.email,
      "School request approved",
      `Your school "${school.name}" (${school.code}) is ready. Please sign in again to continue.`
    ).catch(() => {});

    return success(
      res,
      {
        request: requestView(request),
        school: { id: school._id.toString(), name: school.name, code: school.code },
        campus: { id: campus._id.toString(), name: campus.name, campusNo: campus.campusNo },
      },
      "School request approved — school created"
    );
  } catch (err) {
    // Roll everything back so the request can be approved again cleanly:
    // 1) unlink the admin (only if we linked them to the school we created),
    // 2) delete the campus + school created in this attempt, 3) reset the
    // request to pending.
    await User.updateOne(
      { _id: request.requestedBy, schoolId: school ? school._id : null },
      { $set: { schoolId: null, campusId: null } }
    ).catch(() => {});
    if (campus) await Campus.deleteOne({ _id: campus._id }).catch(() => {});
    if (school) await School.deleteOne({ _id: school._id }).catch(() => {});
    await SchoolRequest.updateOne(
      { _id: request._id },
      { $set: { status: "pending", decidedAt: null, decidedBy: null, schoolId: null } }
    ).catch(() => {});
    throw err;
  }
});

/**
 * POST /api/school-requests/:id/reject — SuperAdmin rejects. body: { reason? }
 */
const rejectSchoolRequest = asyncHandler(async (req, res) => {
  const request = await SchoolRequest.findById(req.params.id);
  if (!request) throw new ApiError(404, "School request not found");
  if (request.status !== "pending") {
    throw new ApiError(400, `This request was already ${request.status}`);
  }

  request.status = "rejected";
  request.decidedAt = new Date();
  request.decidedBy = req.user.id;
  request.rejectReason = (req.body && req.body.reason) || "";
  await request.save();

  const admin = await User.findById(request.requestedBy).catch(() => null);
  if (admin) {
    await sendNotification(
      admin.email,
      "School request rejected",
      `Your request for "${request.schoolName}" was not approved.${request.rejectReason ? ` Reason: ${request.rejectReason}` : ""}`
    ).catch(() => {});
  }

  return success(res, requestView(request), "School request rejected");
});

module.exports = {
  createSchoolRequest,
  getMySchoolRequest,
  getSchoolRequests,
  approveSchoolRequest,
  rejectSchoolRequest,
};
