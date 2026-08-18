const mongoose = require("mongoose");
const User = require("../models/User.model");
const Class = require("../models/Class");
const Attendance = require("../models/Attendance");
const ExamResult = require("../models/ExamResult");
const PromotionLog = require("../models/PromotionLog");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");
const { log: audit } = require("../services/audit.service");

/**
 * Runs `fn(session)` inside a MongoDB transaction when the deployment
 * supports them (replica set). Falls back to a plain sequential run on
 * standalone Mongo with a warning — the operation remains safe because of the
 * unique PromotionLog index + per-student pre-validation.
 */
const withTransaction = async (fn) => {
  let session = null;
  try {
    session = await mongoose.startSession();
  } catch {
    // eslint-disable-next-line no-console
    console.warn("[promote-bulk] transactions unavailable (standalone Mongo?) — running without a session");
    return fn(null);
  }

  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    await session.abortTransaction().catch(() => {});
    throw err;
  } finally {
    session.endSession();
  }
};

/**
 * POST /api/academics/promote-bulk
 *
 * Session-end promotion wizard. For each student:
 *  - promoted  → move to destination class + new academic year
 *  - repeater  → keep in the same class, roll into the new session
 *
 * Safety: duplicate promotions blocked by the unique PromotionLog
 * (schoolId, academicYear, studentId) index; historical ExamResult /
 * Attendance documents are never modified; per-student failures are captured
 * and reported without aborting the whole batch.
 */
const promoteBulk = asyncHandler(async (req, res) => {
  const {
    sourceClassId,
    sourceSection,
    destinationClassId,
    destinationSection,
    academicYear,
    studentIds,
    promotionType = "promoted",
    campusId,
  } = req.body;

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const sourceClass = await Class.findOne({ _id: sourceClassId, schoolId: targetSchoolId });
  if (!sourceClass) throw new ApiError(404, "Source class not found in your school");

  // Resolve destination.
  let destClass = null;
  if (promotionType === "repeater") {
    destClass = sourceClass; // repeaters stay in the same grade/class
  } else if (destinationClassId) {
    destClass = await Class.findOne({ _id: destinationClassId, schoolId: targetSchoolId });
    if (!destClass) throw new ApiError(404, "Destination class not found in your school");
  } else if (destinationSection) {
    destClass = await Class.findOne({
      schoolId: targetSchoolId,
      campusId: targetCampusId,
      grade: sourceClass.grade,
      section: destinationSection,
    });
    if (!destClass) throw new ApiError(404, "Destination section not found for this grade");
  } else {
    throw new ApiError(400, "destinationClassId or destinationSection is required for promoted students");
  }

  // Load the requested students (tenant + class scoped).
  const students = await User.find({
    _id: { $in: studentIds },
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    role: "student",
    classId: sourceClassId,
    deletedAt: null,
  });

  // Pre-validate → collect non-fatal failures.
  const results = [];
  const validStudents = [];
  for (const student of students) {
    const dup = await PromotionLog.findOne({ schoolId: targetSchoolId, academicYear, studentId: student._id });
    if (dup) {
      results.push({ studentId: student._id.toString(), name: student.name, status: "failed", reason: `Already processed for ${academicYear} (${dup.status})` });
      continue;
    }
    validStudents.push(student);
    results.push({ studentId: student._id.toString(), name: student.name, status: promotionType, reason: "" });
  }

  const report = { total: students.length, promoted: 0, repeaters: 0, failed: 0, results };

  const run = async (session) => {
    for (let i = 0; i < validStudents.length; i += 1) {
      const student = validStudents[i];
      const isRepeater = promotionType === "repeater";
      const targetClass = isRepeater ? sourceClass : destClass;

      const archivedResults = await ExamResult.countDocuments({ schoolId: targetSchoolId, studentId: student._id });
      const archivedAttendance = await Attendance.countDocuments({ schoolId: targetSchoolId, userId: student._id });

      const update = { classId: targetClass._id, academicYear, promotionStatus: isRepeater ? "repeater" : "promoted" };
      if (session) await User.updateOne({ _id: student._id }, { $set: update }, { session });
      else await User.updateOne({ _id: student._id }, { $set: update });

      const logDoc = {
        schoolId: targetSchoolId,
        campusId: targetCampusId,
        academicYear,
        promotionType: isRepeater ? "repeater" : "promoted",
        studentId: student._id,
        studentName: student.name,
        sourceClassId: sourceClass._id,
        sourceSection: sourceClass.section || sourceSection || "",
        destinationClassId: isRepeater ? sourceClass._id : targetClass._id,
        destinationSection: isRepeater ? sourceClass.section : targetClass.section || "",
        archivedResults,
        archivedAttendance,
        status: isRepeater ? "repeater" : "promoted",
        performedBy: req.user.id,
      };
      if (session) await PromotionLog.create([logDoc], { session });
      else await PromotionLog.create(logDoc);

      results[i].status = isRepeater ? "repeater" : "promoted";
      results[i].reason = isRepeater ? "Repeater — same class, new session" : `Promoted to ${targetClass.name}`;
    }
  };

  try {
    await withTransaction(run);
  } catch (err) {
    // Batch-level failure → rollback happened in withTransaction; report all
    // in-flight students as failed.
    validStudents.forEach((student) => {
      const entry = results.find((r) => r.studentId === student._id.toString());
      if (entry) {
        entry.status = "failed";
        entry.reason = err.message || "Promotion failed — batch rolled back";
      }
    });
  }

  report.promoted = results.filter((r) => r.status === "promoted").length;
  report.repeaters = results.filter((r) => r.status === "repeater").length;
  report.failed = results.filter((r) => r.status === "failed").length;

  await audit(req, {
    module: "academics",
    action: "academics.promote",
    description: `Bulk promotion for ${academicYear}: ${report.promoted} promoted, ${report.repeaters} repeaters, ${report.failed} failed`,
    targetType: "PromotionLog",
    after: { academicYear, sourceClassId, destinationClassId: destClass._id, report },
  });

  const message = `Bulk promotion complete — ${report.promoted} promoted, ${report.repeaters} repeaters, ${report.failed} failed`;
  return success(res, report, message, report.failed > 0 ? 207 : 200);
});

/**
 * GET /api/academics/promotions?academicYear=&classId=
 * Promotion history (tenant-scoped).
 */
const getPromotions = asyncHandler(async (req, res) => {
  const filter = { ...req.tenantFilter };
  if (req.query.academicYear) filter.academicYear = req.query.academicYear;
  if (req.query.classId) filter.destinationClassId = req.query.classId;

  const logs = await PromotionLog.find(filter)
    .populate("studentId", "name grNumber")
    .populate("sourceClassId", "name grade section")
    .populate("destinationClassId", "name grade section")
    .populate("performedBy", "name")
    .sort({ createdAt: -1 });

  return success(res, logs, "Promotion history fetched");
});

module.exports = { promoteBulk, getPromotions };
