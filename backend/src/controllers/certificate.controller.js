const crypto = require("crypto");
const LeavingCertificate = require("../models/LeavingCertificate");
const FeeChallan = require("../models/FeeChallan");
const BookBorrow = require("../models/BookBorrow");
const User = require("../models/User.model");
const School = require("../models/School");
const Campus = require("../models/Campus");
const Class = require("../models/Class");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");
const { generateCertificatePdf } = require("../services/certificatePdf.service");
const { log: audit } = require("../services/audit.service");
const env = require("../config/env");

/**
 * Deterministic, unique certificate hash (HMAC-style digest of record
 * identity + secret). Used by the public verification endpoint to prove
 * genuineness without exposing internal IDs.
 */
const hashCertificate = (schoolId, studentId, certificateNumber, leavingDate) =>
  crypto
    .createHash("sha256")
    .update([String(schoolId), String(studentId), certificateNumber, new Date(leavingDate).toISOString(), env.certificateHashSecret].join("|"))
    .digest("hex");

/**
 * GET /api/certificates/clearance/:studentId
 * Pre-issuance clearance: 0 outstanding fee + 0 active/unreturned books.
 */
const getClearance = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const student = await User.findOne({ _id: studentId, role: "student", ...req.tenantFilter })
    .populate("classId", "name grade section");
  if (!student) throw new ApiError(404, "Student not found");

  const challans = await FeeChallan.find({
    schoolId: student.schoolId,
    studentId: student._id,
    status: { $in: ["unpaid", "partial"] },
  });
  const feeDue = challans.reduce((sum, c) => sum + Math.max((c.payableWithinDueDate || 0) - (c.paidAmount || 0), 0), 0);

  const booksPending = await BookBorrow.countDocuments({
    schoolId: student.schoolId,
    userId: student._id,
    status: { $in: ["issued", "overdue"] },
  });

  const isClear = feeDue === 0 && booksPending === 0;
  const obstacles = [];
  if (feeDue > 0) obstacles.push({ type: "fee", message: `Outstanding fee balance of PKR ${feeDue.toLocaleString()}` });
  if (booksPending > 0) obstacles.push({ type: "books", message: `${booksPending} unreturned book(s)` });

  return success(
    res,
    {
      student: { id: student._id, name: student.name, grNumber: student.grNumber, className: student.classId ? `${student.classId.name} (${student.classId.grade}-${student.classId.section})` : "—" },
      isClear,
      feeDue,
      booksPending,
      obstacles,
    },
    isClear ? "Student is fully cleared for certificate issuance" : "Student has outstanding clearances"
  );
});

/**
 * POST /api/certificates/issue
 * Issues a School Leaving / Character Certificate after clearance (or with
 * forceIssue for exceptional cases — always audit-logged).
 */
const issueCertificate = asyncHandler(async (req, res) => {
  const { studentId, certificateType, leavingDate, reasonForLeaving, conduct, forceIssue, campusId } = req.body;
  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const student = await User.findOne({ _id: studentId, role: "student", schoolId: targetSchoolId });
  if (!student) throw new ApiError(404, "Student not found in your school");

  const classObj = student.classId ? await Class.findById(student.classId) : null;
  const className = classObj ? `${classObj.name} (${classObj.grade}-${classObj.section || "A"})` : "—";

  // Clearance gate (bypassable only with forceIssue — audit-logged).
  let feeDue = 0;
  let booksPending = 0;
  if (!forceIssue) {
    const challans = await FeeChallan.find({ schoolId: targetSchoolId, studentId, status: { $in: ["unpaid", "partial"] } });
    feeDue = challans.reduce((sum, c) => sum + Math.max((c.payableWithinDueDate || 0) - (c.paidAmount || 0), 0), 0);
    booksPending = await BookBorrow.countDocuments({ schoolId: targetSchoolId, userId: studentId, status: { $in: ["issued", "overdue"] } });
    if (feeDue > 0 || booksPending > 0) {
      throw new ApiError(
        409,
        `Student is not cleared: ${feeDue > 0 ? `PKR ${feeDue} fee due` : ""}${feeDue > 0 && booksPending > 0 ? " and " : ""}${booksPending > 0 ? `${booksPending} unreturned book(s)` : ""}. Resolve clearances or use forceIssue with justification.`
      );
    }
  }

  // Certificate number: SLC-YYYY-schoolSeq (per-school sequence, race-safe retry).
  const year = new Date(leavingDate).getFullYear();
  let certificateNumber = "";
  let attempts = 0;
  while (attempts < 5) {
    attempts += 1;
    const seq = (await LeavingCertificate.countDocuments({ schoolId: targetSchoolId })) + attempts;
    const candidate = `${certificateType === "character" ? "CHC" : "SLC"}-${year}-${String(seq).padStart(4, "0")}`;
    const existing = await LeavingCertificate.findOne({ certificateNumber: candidate }).select("_id");
    if (!existing) {
      certificateNumber = candidate;
      break;
    }
  }
  if (!certificateNumber) throw new ApiError(409, "Could not allocate a unique certificate number — please retry");

  const certificateHash = hashCertificate(targetSchoolId, studentId, certificateNumber, leavingDate);

  const certificate = await LeavingCertificate.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    studentId,
    certificateType: certificateType || "leaving",
    certificateNumber,
    certificateHash,
    admissionNumber: student.grNumber || "",
    admissionDate: student.admissionDate || null,
    leavingDate,
    className,
    reasonForLeaving,
    conduct: conduct || "Good",
    clearance: { wasClear: feeDue === 0 && booksPending === 0, feeDue, booksPending },
    createdBy: req.user.id,
  });

  await audit(req, {
    module: "certificates",
    action: "certificates.issue",
    description: `${certificateType} issued for ${student.name}${forceIssue ? " (FORCED — clearance bypassed)" : ""}`,
    targetType: "LeavingCertificate",
    targetId: certificate._id,
    after: { certificateNumber, certificateHash, studentId, forceIssue: Boolean(forceIssue) },
  });

  return success(res, certificate, `${certificateType === "character" ? "Character certificate" : "Leaving certificate"} issued`, 201);
});

/**
 * GET /api/certificates/:id/pdf
 * Generates the certificate PDF on demand (school logo, student details,
 * signature area, security hash, and a QR pointing to the public verifier).
 */
const getCertificatePdf = asyncHandler(async (req, res) => {
  const certificate = await LeavingCertificate.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!certificate) throw new ApiError(404, "Certificate not found");

  // Owner-scope guard: students only their own, parents only their children.
  if (req.user.role === "student" && certificate.studentId.toString() !== req.user.id) {
    throw new ApiError(403, "You can only download your own certificate");
  }
  if (req.user.role === "parent") {
    const parent = await User.findById(req.user.id);
    const allowed = (parent?.childrenIds || []).some((id) => id.toString() === certificate.studentId.toString());
    if (!allowed) throw new ApiError(403, "You can only download your children's certificates");
  }

  const [school, campus, student] = await Promise.all([
    School.findById(certificate.schoolId),
    Campus.findById(certificate.campusId),
    User.findById(certificate.studentId),
  ]);

  const verifyUrl = `${env.publicAppUrl}/verify/certificate/${certificate.certificateHash}`;
  const pdfBuffer = await generateCertificatePdf({ certificate, school, campus, student, verifyUrl });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `inline; filename="${certificate.certificateNumber}.pdf"`);
  return res.send(pdfBuffer);
});

/**
 * GET /api/certificates/verify/:hash — PUBLIC (no auth).
 * Verifies a certificate by its security hash. Returns only display-safe data
 * — never internal MongoDB IDs.
 */
const verifyCertificate = asyncHandler(async (req, res) => {
  const { hash } = req.params;
  const certificate = await LeavingCertificate.findOne({ certificateHash: hash }).select(
    "certificateNumber certificateHash certificateType studentId className leavingDate reasonForLeaving conduct createdAt schoolId verificationStatus"
  );
  if (!certificate) {
    return success(res, { isGenuine: false, message: "Certificate not found" }, "Certificate not found");
  }

  const [school, student] = await Promise.all([
    School.findById(certificate.schoolId).select("name city"),
    User.findById(certificate.studentId).select("name grNumber"),
  ]);

  // Mark as verified on first successful public check.
  if (certificate.verificationStatus !== "verified") {
    certificate.verificationStatus = "verified";
    certificate.verifiedAt = new Date();
    await certificate.save();
  }

  return success(
    res,
    {
      isGenuine: true,
      certificateNumber: certificate.certificateNumber,
      certificateType: certificate.certificateType,
      studentName: student?.name || "Student",
      grNumber: student?.grNumber || "—",
      className: certificate.className,
      schoolName: school?.name || "School",
      schoolCity: school?.city || "",
      issueDate: certificate.createdAt,
      leavingDate: certificate.leavingDate,
      conduct: certificate.conduct,
      verificationStatus: certificate.verificationStatus,
    },
    "Certificate is genuine"
  );
});

/**
 * GET /api/certificates?studentId= — tenant-scoped certificate list.
 */
const getCertificates = asyncHandler(async (req, res) => {
  const filter = { ...req.tenantFilter };
  if (req.query.studentId) filter.studentId = req.query.studentId;
  if (req.query.certificateType) filter.certificateType = req.query.certificateType;

  const certificates = await LeavingCertificate.find(filter)
    .populate("studentId", "name grNumber")
    .populate("createdBy", "name")
    .sort({ createdAt: -1 });

  return success(res, certificates, "Certificates fetched");
});

module.exports = {
  getClearance,
  issueCertificate,
  getCertificatePdf,
  verifyCertificate,
  getCertificates,
};
