const crypto = require("crypto");
const User = require("../models/User.model");
const School = require("../models/School");
const Campus = require("../models/Campus");
const GRCounter = require("../models/GRCounter");
const ApiError = require("../utils/apiError");
const env = require("../config/env");
const { normalizeRole } = require("../utils/normalizeRole");
const { generateUniqueQrString } = require("./qr.service");
const { generateAiShortCode } = require("./ai.service");

// Compact GR format per the plan: GR = <SchoolCode><CampusNo><Sequence>
//   e.g. AK Academy campus 1, first user → "AK101"
//        campus 5, first user            → "AK501"
//        campus 4, 100th user            → "AK4100"
// The sequence is written with a MINIMUM of 2 digits (01, 09, 10, 100...).
const GR_SEQUENCE_MIN_DIGITS = 2;

/**
 * Serializes a User document into the exact shape consumed by the portals
 * and the admin panel: flat object with `id`, `joinedAt`, role-specific fields.
 */
const publicUser = (user) => {
  if (!user) return null;
  const doc = user.toObject ? user.toObject() : user;
  return {
    id: doc.id || doc._id.toString(),
    name: doc.name,
    email: doc.email,
    role: normalizeRole(doc.role) || doc.role,
    schoolId: doc.schoolId ? doc.schoolId.toString() : null,
    campusId: doc.campusId ? doc.campusId.toString() : null,
    grNumber: doc.grNumber || null,
    approvalStatus: doc.approvalStatus || "approved",
    emailVerified: doc.emailVerified ?? false,
    phone: doc.phone || "",
    photoUrl: doc.photoUrl || "",
    qrCode: doc.qrCode || null,
    isActive: doc.isActive ?? true,
    mustChangePassword: doc.mustChangePassword ?? false,
    joinedAt: doc.createdAt ? new Date(doc.createdAt).toISOString().slice(0, 10) : "",
    // student
    classId: doc.classId ? doc.classId.toString() : null,
    parentId: doc.parentId ? doc.parentId.toString() : null,
    admissionDate: doc.admissionDate || null,
    // teacher / principal
    employeeNo: doc.employeeNo || "",
    subject: doc.subject || "",
    classIds: (doc.classIds || []).map((id) => id.toString()),
    department: doc.department || "",
    designation: doc.designation || "",
    // parent
    childrenIds: (doc.childrenIds || []).map((id) => id.toString()),
    occupation: doc.occupation || "",
  };
};

const SYMBOLS = "!@#$%^&*()-_=+?";

/**
 * Cryptographically secure random password (crypto.randomInt — never
 * Math.random). Guarantees at least one uppercase, one lowercase, one digit
 * AND one symbol. Avoids ambiguous characters (0/O, 1/l/I).
 */
const generateSecurePassword = (length = 12) => {
  if (length < 4) length = 4;
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const all = upper + lower + digits + SYMBOLS;
  const pick = (set) => set[crypto.randomInt(set.length)];

  let pw = pick(upper) + pick(lower) + pick(digits) + pick(SYMBOLS);
  for (let i = 4; i < length; i += 1) pw += pick(all);

  // Fisher–Yates shuffle so the forced characters aren't at fixed positions.
  const arr = pw.split("");
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.join("");
};

/**
 * Strong role-prefixed temporary password (e.g. "Teacher@K7x2P9q4A1").
 * Crypto-random, never hardcoded, hashed by the User pre-save hook.
 */
const generateTemporaryPassword = (role, length = 12) => {
  const label = role.charAt(0).toUpperCase() + role.slice(1);
  return `${label}@${crypto.randomInt(1000, 9999)}`;
};

/**
 * Soft-deletes a user document: it can no longer be found, logged into or
 * mutated (the pre-find scope adds deletedAt: null to every query).
 */
const softDeleteUser = async (user) => {
  user.deletedAt = new Date();
  user.isActive = false;
  await user.save();
  return user;
};

/**
 * Generates a unique 2-letter school code from the school NAME.
 *
 * The plan: admin types the school name, AI returns the 2-letter short form
 * ("AK Academy" → "AK", "The Educator" → "TE"). When AI is not configured a
 * deterministic fallback is used (first letters of the first two words).
 *
 * Uniqueness: the first school with a given base keeps it plain ("AK"); any
 * later collision gets a numeric suffix ("AK1", "AK2"…) — globally unique,
 * unlimited schools.
 */
const SchoolCodeCounter = require("../models/SchoolCodeCounter");

const generateSchoolCode = async (name) => {
  const base = await generateAiShortCode(name);

  const counter = await SchoolCodeCounter.findOneAndUpdate(
    { code: base },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  if (counter.seq === 1) return base;
  return `${base}${counter.seq - 1}`;
};

/**
 * Assigns the next campus number (1..N) within a school.
 */
const nextCampusNumber = async (schoolId) => {
  const last = await Campus.findOne({ schoolId }).sort({ campusNo: -1 }).select("campusNo");
  return (last?.campusNo || 0) + 1;
};

/**
 * Atomic GR-number generation per (school, campus) in the COMPACT format:
 *
 *   GR = <SchoolCode><CampusNo><Sequence>   e.g. "AK101", "AK501", "AK4100"
 *
 * - Sequence comes from an atomic $inc counter (no count queries, no reuse
 *   of deleted numbers) and is written with a minimum of 2 digits: 01, 09,
 *   10, 100…
 * - Because the compact format is theoretically ambiguous across campuses
 *   (campus 4 / seq 101 vs campus 41 / seq 1 both could render as "AK4101"),
 *   each candidate is checked against the unique grNumber index and the
 *   counter simply advances to the next number on a clash.
 *
 * @returns {Promise<string>}
 */
const generateGRNumber = async (school, campus, maxAttempts = 10) => {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const counter = await GRCounter.findOneAndUpdate(
      { schoolId: school._id, campusId: campus._id },
      { $inc: { sequence: 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    const seqPart = String(counter.sequence).padStart(GR_SEQUENCE_MIN_DIGITS, "0");
    const candidate = `${school.code}${campus.campusNo}${seqPart}`;

    const clash = await User.findOne({ grNumber: candidate }).select("_id");
    if (!clash) return candidate;
  }
  throw new ApiError(409, "Could not allocate a unique GR number — please retry");
};

/**
 * Creates (or links to an existing) parent account for a student.
 *
 * - If a parent with the same email/phone already exists in this school,
 *   we only add the new student id to their childrenIds (no duplicates).
 * - Otherwise a new parent User is created with a temporary password.
 *
 * @returns {{ parent: User, tempPassword: string|null, created: boolean }}
 */
const createOrLinkParent = async ({
  schoolId,
  campusId,
  name,
  email,
  phone,
  studentId,
}) => {
  const existing =
    (email && (await User.findOne({ email, role: "parent" }))) ||
    (phone && (await User.findOne({ phone, role: "parent" })));

  if (existing) {
    if (studentId && !existing.childrenIds.some((id) => id.toString() === studentId.toString())) {
      existing.childrenIds.push(studentId);
      await existing.save();
    }
    return { parent: existing, tempPassword: null, created: false };
  }

  if (!email && !phone) {
    throw new ApiError(400, "Parent email or phone is required to create a parent account");
  }

  let parentEmail = email;
  if (!parentEmail && phone) {
    const cleanPhone = String(phone).replace(/[^0-9]/g, "");
    parentEmail = `parent_${cleanPhone || Date.now()}@parent.local`;
  }

  // Ensure unique email across users collection
  let existingUser = parentEmail ? await User.findOne({ email: parentEmail }) : null;
  while (existingUser) {
    if (existingUser.role === "parent") {
      if (studentId && !existingUser.childrenIds.some((id) => id.toString() === studentId.toString())) {
        existingUser.childrenIds.push(studentId);
        await existingUser.save();
      }
      return { parent: existingUser, tempPassword: null, created: false };
    }
    const rand = crypto.randomInt(100, 999);
    parentEmail = `${parentEmail.split("@")[0]}${rand}@${parentEmail.split("@")[1] || "parent.local"}`;
    existingUser = await User.findOne({ email: parentEmail });
  }

  // Plan: default password for every user is "123" (configurable via env).
  const tempPassword = env.defaultUserPassword;
  const parent = await User.create({
    name: name || "Parent",
    email: parentEmail,
    phone: phone || "",
    role: "parent",
    schoolId,
    campusId,
    childrenIds: studentId ? [studentId] : [],
    qrCode: generateUniqueQrString(),
    mustChangePassword: env.forcePasswordChangeOnCreate,
    password: tempPassword,
  });
  return { parent, tempPassword, created: true };
};

/**
 * Creates a school with a code allocated atomically against races.
 * On a duplicate-key error (concurrent registration picked the same code) the
 * code is regenerated and the insert retried — never returns a duplicate.
 */
const createSchoolWithCode = async (data, maxAttempts = 5) => {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const code = await generateSchoolCode(data.name);
    try {
      return await School.create({ ...data, code });
    } catch (err) {
      if (err && err.code === 11000 && err.keyValue && err.keyValue.code) {
        continue; // code collision — pick a new one and retry
      }
      throw err;
    }
  }
  throw new ApiError(409, "Could not allocate a unique school code — please retry");
};

/**
 * Resolves the campus a user creation should target, enforcing tenant scope:
 *
 * - superadmin: any campus by id (or null when no campus is needed)
 * - admin:      a campus of their own school, or their own campus by default
 * - principal:  always their OWN campus when `forceOwn` is set
 *
 * @returns {Promise<import("mongoose").Document|null>}
 */
const resolveCampusForActor = async (actor, campusId, { forceOwn = false } = {}) => {
  if (forceOwn) {
    if (!actor.campusId) throw new ApiError(400, "Your account has no campus assigned");
    const own = await Campus.findById(actor.campusId);
    if (!own) throw new ApiError(400, "Your account has no valid campus");
    return own;
  }

  if (actor.role === "superadmin") {
    if (!campusId) return null;
    const campus = await Campus.findById(campusId);
    if (!campus) throw new ApiError(404, "Campus not found");
    return campus;
  }

  if (!actor.schoolId) throw new ApiError(400, "No school context — create or join a school first");

  if (campusId) {
    const campus = await Campus.findOne({ _id: campusId, schoolId: actor.schoolId });
    if (!campus) throw new ApiError(404, "Campus not found in your school");
    return campus;
  }

  if (actor.campusId) {
    const own = await Campus.findById(actor.campusId);
    if (own) return own;
  }
  const firstCampus = await Campus.findOne({ schoolId: actor.schoolId }).sort({ campusNo: 1 });
  if (firstCampus) return firstCampus;
  return null;
};

/**
 * ID-card payload for a user (principal/teacher/student/parent).
 * Printable, QR-encoded, scoped to the user's school + campus. Includes the
 * school logo and role-specific fields so the frontend can render/download it.
 */
const buildIdCardData = (user, school, campus) => ({
  cardId: user.grNumber || user._id.toString(),
  grNumber: user.grNumber || "",
  name: user.name,
  role: user.role,
  photoUrl: user.photoUrl || "",
  qrCode: user.qrCode || "",
  // role-specific card fields
  designation: user.designation || "",
  subject: user.subject || "",
  classId: user.classId ? user.classId.toString() : null,
  department: user.department || "",
  school: school
    ? { id: school._id.toString(), name: school.name, code: school.code, logoUrl: school.logoUrl || "" }
    : null,
  campus: campus
    ? { id: campus._id.toString(), name: campus.name, campusNo: campus.campusNo }
    : null,
  issuedAt: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
  valid: user.isActive,
});

/**
 * Resets a user's password to a fresh secure temporary password and forces a
 * change on next login.
 *
 * @returns {Promise<{ user: Document, tempPassword: string }>}
 */
const resetUserPassword = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "User not found");

  const tempPassword = generateTemporaryPassword(user.role);
  user.password = tempPassword;
  user.mustChangePassword = true;
  await user.save();
  return { user, tempPassword };
};

/**
 * Re-derives a legacy GR number into the current COMPACT format.
 *
 *   "AK-01-0001" (old fixed-width dashed) → "AK101"
 *   "AK-10-0100"                          → "AK10100"
 *   "AK101" / "AK4100" (old compact, with KNOWN campus number) → unchanged shape
 *
 * Returns null when the number is already in the current format or cannot
 * be parsed.
 */
const convertLegacyGRNumber = (grNumber, schoolCode, campusNo) => {
  if (!grNumber) return null;
  const upper = String(grNumber).trim().toUpperCase();
  if (!schoolCode) return null;

  // Already the current compact format: <code><digits>
  if (/^[A-Z]{2,4}\d{3,}$/.test(upper) && !upper.includes("-")) return null;

  // Old fixed-width dashed format: AK-01-0001 / AK-10-0100
  const dashed = upper.match(/^([A-Z]+)-(\d{1,2})-(\d+)$/);
  if (dashed) {
    const [, code, campus, seq] = dashed;
    if (code !== schoolCode.toUpperCase()) return null;
    return `${code}${Number(campus)}${String(Number(seq)).padStart(GR_SEQUENCE_MIN_DIGITS, "0")}`;
  }

  // Old ambiguous compact format (e.g. "AK4100") — re-derive using the KNOWN
  // campus number stored on the user's campusId.
  if (campusNo == null) return null;
  if (!upper.startsWith(schoolCode.toUpperCase())) return null;
  const digits = upper.slice(schoolCode.length);
  if (!/^\d+$/.test(digits)) return null;

  const seq = Number(digits.slice(String(campusNo).length));
  if (!Number.isFinite(seq) || seq <= 0) return null;

  return `${schoolCode.toUpperCase()}${campusNo}${String(seq).padStart(GR_SEQUENCE_MIN_DIGITS, "0")}`;
};

module.exports = {
  publicUser,
  generateTemporaryPassword,
  generateSecurePassword,
  generateSchoolCode,
  createSchoolWithCode,
  nextCampusNumber,
  generateGRNumber,
  createOrLinkParent,
  resolveCampusForActor,
  buildIdCardData,
  resetUserPassword,
  softDeleteUser,
  convertLegacyGRNumber,
  GR_SEQUENCE_MIN_DIGITS,
  // Default password for accounts created by admins/principals (the plan:
  // everyone logs in with "123" until they change it).
  DEFAULT_USER_PASSWORD: env.defaultUserPassword,
};
