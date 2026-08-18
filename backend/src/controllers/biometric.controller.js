const mongoose = require("mongoose");
const BiometricDevice = require("../models/BiometricDevice");
const User = require("../models/User.model");
const School = require("../models/School");
const Class = require("../models/Class");
const Attendance = require("../models/Attendance");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");
const { normalizeDate, getDayRange } = require("../utils/dateUtils");
const whatsapp = require("../services/whatsapp.service");
const { log: audit } = require("../services/audit.service");
const env = require("../config/env");

const isDuplicateKeyError = (err) => !!(err && (err.code === 11000 || err.codeName === "DuplicateKey"));

/* ────────────────────────── Device CRUD ────────────────────────── */

const listDevices = asyncHandler(async (req, res) => {
  const filter = { ...req.tenantFilter };
  if (req.query.campusId) filter.campusId = req.query.campusId;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === "true";

  const devices = await BiometricDevice.find(filter).sort({ createdAt: -1 });
  return success(res, devices, "Biometric devices fetched");
});

const createDevice = asyncHandler(async (req, res) => {
  const { deviceId, name, ipAddress, port, location, protocol, authToken, config, campusId } = req.body;
  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const device = await BiometricDevice.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    deviceId,
    name,
    ipAddress: ipAddress || "",
    port: port || 4370,
    location: location || "",
    protocol: protocol || "adms",
    authToken: authToken || "",
    config: config || {},
  });

  await audit(req, {
    module: "biometric",
    action: "biometric.manage",
    description: `Registered biometric device "${name}" (${deviceId})`,
    targetType: "BiometricDevice",
    targetId: device._id,
    after: { deviceId, name, protocol, location },
  });

  return success(res, device, "Biometric device registered", 201);
});

const updateDevice = asyncHandler(async (req, res) => {
  const device = await BiometricDevice.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!device) throw new ApiError(404, "Device not found");

  const allowed = ["name", "ipAddress", "port", "location", "protocol", "authToken", "config", "isActive"];
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) device[f] = req.body[f];
  });
  await device.save();

  await audit(req, {
    module: "biometric",
    action: "biometric.manage",
    description: `Updated biometric device "${device.name}"`,
    targetType: "BiometricDevice",
    targetId: device._id,
    after: { name: device.name, isActive: device.isActive, protocol: device.protocol },
  });

  return success(res, device, "Device updated");
});

const deleteDevice = asyncHandler(async (req, res) => {
  const device = await BiometricDevice.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!device) throw new ApiError(404, "Device not found");

  await BiometricDevice.deleteOne({ _id: device._id });

  await audit(req, {
    module: "biometric",
    action: "biometric.manage",
    description: `Removed biometric device "${device.name}"`,
    targetType: "BiometricDevice",
    targetId: device._id,
    after: { deviceId: device.deviceId },
  });

  return success(res, { id: req.params.id }, "Device removed");
});

/* ─────────────────────── ADMS push listener ─────────────────────── */

/**
 * POST /api/biometric/adms/push
 *
 * Receives punch data from compatible attendance devices (ZKTeco/eSSL ADMS
 * protocol style). The adapter model keeps this endpoint provider-agnostic:
 * devices authenticate with a per-device `authToken` (or in explicit
 * BIOMETRIC_DEV_MODE), and the tenant is resolved from the device record —
 * never from untrusted payload fields.
 */
const admsPush = asyncHandler(async (req, res) => {
  const { deviceId, biometricId, timestamp, status, punches } = req.body;

  const device = await BiometricDevice.findOne({ deviceId, isActive: true });
  if (!device) {
    // Tenant resolution depends on the device record — registration is always
    // required (BIOMETRIC_DEV_MODE only relaxes the auth-token check).
    throw new ApiError(404, `Unknown or inactive device "${deviceId}" — register it in the admin panel first`);
  }

  // Device authentication.
  if (device.authToken && !env.biometricDevMode) {
    const provided = req.headers["x-device-token"] || "";
    if (!provided || provided !== device.authToken) {
      throw new ApiError(401, "Invalid device token");
    }
  }

  const list = Array.isArray(punches) ? punches : [{ biometricId, timestamp, status }];

  const summary = { received: list.length, recorded: 0, duplicates: 0, unmatched: 0, matchedUsers: [] };

  for (const punch of list) {
    const id = String(punch.biometricId || "").trim();
    const punchDate = new Date(punch.timestamp || Date.now());
    if (!id) {
      summary.unmatched += 1;
      continue;
    }

    // Match within the device's own tenant only (no cross-tenant lookups).
    const user = await User.findOne({
      schoolId: device.schoolId,
      role: "student",
      deletedAt: null,
      $or: [{ biometricId: id }, { grNumber: id }],
    });

    if (!user) {
      summary.unmatched += 1;
      device.lastError = `Unmatched biometricId ${id}`;
      continue;
    }

    const dateRange = getDayRange(punchDate);
    const statusToSave = punch.status && ["present", "absent", "late", "leave"].includes(punch.status) ? punch.status : "present";
    const checkIn = punchDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

    const existing = await Attendance.findOne({ schoolId: device.schoolId, campusId: device.campusId, userId: user._id, date: dateRange });

    if (existing) {
      summary.duplicates += 1;
      continue; // duplicate punch — never overwrite a recorded attendance
    }

    try {
      await Attendance.create({
        schoolId: device.schoolId,
        campusId: device.campusId,
        userId: user._id,
        userRole: "student",
        classId: user.classId || null,
        date: normalizeDate(punchDate),
        status: statusToSave,
        checkInTime: checkIn,
        source: "biometric",
        deviceId: String(device.deviceId),
        biometricId: id,
      });
      summary.recorded += 1;
      summary.matchedUsers.push(user._id.toString());
    } catch (err) {
      if (!isDuplicateKeyError(err)) throw err;
      summary.duplicates += 1;
    }
  }

  device.lastSyncAt = new Date();
  device.lastPunchAt = new Date();
  device.lastError = summary.unmatched > 0 ? `${summary.unmatched} unmatched punch(es)` : "";
  await device.save();

  return success(res, summary, `Biometric push processed: ${summary.recorded} recorded, ${summary.duplicates} duplicates, ${summary.unmatched} unmatched`);
});

/* ────────────────────── Absence processing ──────────────────────── */

/**
 * POST /api/biometric/process-absences
 *
 * Administrative job: marks students with NO punch by the configured school
 * start time as absent for the day and dispatches the existing WhatsApp
 * absence alert (reuses whatsapp.sendAbsenceAlert — no second notification
 * system).
 */
const processAbsences = asyncHandler(async (req, res) => {
  const { date, schoolStartTime } = req.body;
  const targetDate = date ? new Date(date) : new Date();
  const startTime = String(schoolStartTime || env.biometricSchoolStartTime || "08:00");

  const filter = { ...req.tenantFilter, role: "student", isActive: true, deletedAt: null };
  const students = await User.find(filter).populate("classId", "name grade section");

  const school = req.user.schoolId ? await School.findById(req.user.schoolId) : null;

  const marked = [];
  const notified = [];
  let skipped = 0;

  for (const student of students) {
    const dateRange = getDayRange(targetDate);
    const existing = await Attendance.findOne({ schoolId: student.schoolId, userId: student._id, date: dateRange });

    if (existing) {
      skipped += 1; // already has a record (punch or manual) — not an absentee
      continue;
    }

    try {
      await Attendance.create({
        schoolId: student.schoolId,
        campusId: student.campusId,
        userId: student._id,
        userRole: "student",
        classId: student.classId || null,
        date: normalizeDate(targetDate),
        status: "absent",
        checkInTime: "",
        remarks: `Auto-absent (no punch by ${startTime})`,
        source: "biometric",
        deviceId: "",
        markedBy: req.user.id,
      });
      marked.push(student._id.toString());
    } catch (err) {
      if (!isDuplicateKeyError(err)) continue;
      skipped += 1;
      continue;
    }

    // WhatsApp absence alert (fire-and-forget; uses existing service).
    try {
      let phone = student.phone;
      if (student.parentId) {
        const parent = await User.findById(student.parentId);
        if (parent?.phone) phone = parent.phone;
      }
      if (phone) {
        const resWa = await whatsapp.sendAbsenceAlert(phone, {
          schoolName: school?.name || "School Administration",
          studentName: student.name,
          grNumber: student.grNumber || "N/A",
          className: student.classId ? `${student.classId.name} (${student.classId.grade}-${student.classId.section || "A"})` : "Class",
          date: targetDate,
        });
        if (resWa.sent) notified.push(student._id.toString());
      }
    } catch {
      /* non-fatal */
    }
  }

  await audit(req, {
    module: "attendance",
    action: "attendance.manage",
    description: `Processed absences for ${new Date(targetDate).toISOString().slice(0, 10)} — ${marked.length} marked absent`,
    targetType: "Attendance",
    after: { date: new Date(targetDate).toISOString().slice(0, 10), markedCount: marked.length, notifiedCount: notified.length },
  });

  return success(
    res,
    { date: new Date(targetDate).toISOString().slice(0, 10), startTime, absentMarked: marked.length, absentees: marked, whatsappNotified: notified.length, alreadyRecorded: skipped },
    `Absence pass complete — ${marked.length} students marked absent${notified.length ? `, ${notified.length} WhatsApp alerts dispatched` : ""}`
  );
});

module.exports = { listDevices, createDevice, updateDevice, deleteDevice, admsPush, processAbsences };
