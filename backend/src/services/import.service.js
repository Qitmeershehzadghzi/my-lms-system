const crypto = require("crypto");
const User = require("../models/User.model");
const School = require("../models/School");
const Campus = require("../models/Campus");
const Class = require("../models/Class");
const ApiError = require("../utils/apiError");
const env = require("../config/env");
const {
  publicUser,
  generateGRNumber,
  createOrLinkParent,
  resolveCampusForActor,
  DEFAULT_USER_PASSWORD,
} = require("./user.service");
const { generateUniqueQrString } = require("./qr.service");

/**
 * Normalizes input string (trims, handles undefined/null)
 */
const cleanStr = (val) => (val !== undefined && val !== null ? String(val).trim() : "");

/**
 * Finds or maps classId for a student from row info (classId, className, grade, section)
 */
const resolveClassId = async (schoolId, campusId, row, classCache) => {
  const rawClass = cleanStr(row.classId || row.class || row.className || row.grade);
  const rawSection = cleanStr(row.section || "A").toUpperCase();

  if (!rawClass) return null;

  // 1. Direct MongoDB ID match
  if (/^[0-9a-fA-F]{24}$/.test(rawClass)) {
    return rawClass;
  }

  // 2. Lookup in cache or DB
  const cacheKey = `${campusId}_${rawClass.toLowerCase()}_${rawSection.toLowerCase()}`;
  if (classCache.has(cacheKey)) {
    return classCache.get(cacheKey);
  }

  // Try matching by name or grade
  let classDoc = await Class.findOne({
    schoolId,
    campusId,
    $or: [
      { name: new RegExp(`^${rawClass}$`, "i") },
      { grade: new RegExp(`^${rawClass}$`, "i"), section: rawSection },
      { name: new RegExp(rawClass, "i") },
    ],
  });

  // If still not found, auto-create a standard class for this campus
  if (!classDoc) {
    try {
      classDoc = await Class.create({
        schoolId,
        campusId,
        name: rawClass.startsWith("Class") || rawClass.startsWith("Grade") ? rawClass : `Class ${rawClass}`,
        grade: rawClass.replace(/[^0-9a-zA-Z]/g, "") || rawClass,
        section: rawSection || "A",
        isActive: true,
      });
    } catch {
      // If concurrent insert happens or fails
      classDoc = await Class.findOne({ schoolId, campusId, name: rawClass });
    }
  }

  if (classDoc) {
    classCache.set(cacheKey, classDoc._id);
    return classDoc._id;
  }

  return null;
};

/**
 * Bulk Import Students with Parent Creation & Linking
 */
const bulkImportStudents = async ({ actor, campusId, rows = [] }) => {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new ApiError(400, "Rows array is required and cannot be empty");
  }

  const campus = await resolveCampusForActor(actor, campusId, {
    forceOwn: actor.role === "principal",
  });
  if (!campus) {
    throw new ApiError(400, "Valid campus is required for student import");
  }

  const school = await School.findById(campus.schoolId);
  if (!school) {
    throw new ApiError(404, "School not found");
  }

  const classCache = new Map();
  const successfulStudents = [];
  const errors = [];

  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    const rowNum = index + 1;

    try {
      const name = cleanStr(row.name || row.fullName || row.studentName);
      if (!name) {
        errors.push({ row: rowNum, error: "Student name is required" });
        continue;
      }

      const phone = cleanStr(row.phone || row.contact || row.studentPhone);
      const gender = cleanStr(row.gender);
      const address = cleanStr(row.address);
      const guardianName = cleanStr(row.guardian || row.fatherName || row.parentName || row.guardianName);
      const parentPhone = cleanStr(row.parentPhone || row.fatherPhone || row.guardianPhone);
      const parentEmail = cleanStr(row.parentEmail || row.fatherEmail || row.guardianEmail).toLowerCase();
      
      // Auto email generation if none provided
      let email = cleanStr(row.email || row.studentEmail).toLowerCase();
      if (!email) {
        const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, "");
        const rand = crypto.randomInt(100, 999);
        email = `${cleanName}${rand}@${school.code.toLowerCase()}.student.local`;
      }

      // Check if student with this email already exists in school
      const existingStudent = await User.findOne({ schoolId: school._id, email });
      if (existingStudent) {
        // Append random digits to ensure unique student email
        const rand = crypto.randomInt(1000, 9999);
        email = `${email.split("@")[0]}_${rand}@${email.split("@")[1] || "student.local"}`;
      }

      const assignedClassId = await resolveClassId(school._id, campus._id, row, classCache);
      const grNumber = await generateGRNumber(school, campus);
      const qrCode = generateUniqueQrString();
      const tempPassword = DEFAULT_USER_PASSWORD;

      // 1. Create Student
      const student = await User.create({
        name,
        email,
        phone,
        role: "student",
        schoolId: school._id,
        campusId: campus._id,
        classId: assignedClassId,
        admissionDate: new Date(),
        isActive: row.status !== "inactive",
        grNumber,
        qrCode,
        mustChangePassword: env.forcePasswordChangeOnCreate,
        password: tempPassword,
      });

      // 2. Create or Link Parent
      let parentInfo = null;
      if (guardianName || parentPhone || parentEmail) {
        try {
          const { parent, created } = await createOrLinkParent({
            schoolId: school._id,
            campusId: campus._id,
            name: guardianName || "Parent",
            email: parentEmail || undefined,
            phone: parentPhone || undefined,
            studentId: student._id,
          });

          student.parentId = parent._id;
          await student.save();

          parentInfo = {
            id: parent._id.toString(),
            name: parent.name,
            phone: parent.phone,
            email: parent.email,
            isNew: created,
          };
        } catch (parentErr) {
          // Log parent link warning but don't fail student creation
          console.warn(`[BulkImport] Parent link warning on row ${rowNum}:`, parentErr.message);
        }
      }

      successfulStudents.push({
        ...publicUser(student),
        parent: parentInfo,
      });
    } catch (err) {
      errors.push({
        row: rowNum,
        name: row.name || "Unknown",
        error: err.message || "Failed to create student",
      });
    }
  }

  return {
    total: rows.length,
    imported: successfulStudents.length,
    failed: errors.length,
    students: successfulStudents,
    errors,
  };
};

/**
 * Bulk Import Teachers
 */
const bulkImportTeachers = async ({ actor, campusId, rows = [] }) => {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new ApiError(400, "Rows array is required and cannot be empty");
  }

  const campus = await resolveCampusForActor(actor, campusId, {
    forceOwn: actor.role === "principal",
  });
  if (!campus) {
    throw new ApiError(400, "Valid campus is required for teacher import");
  }

  const school = await School.findById(campus.schoolId);
  if (!school) {
    throw new ApiError(404, "School not found");
  }

  const successfulTeachers = [];
  const errors = [];

  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    const rowNum = index + 1;

    try {
      const name = cleanStr(row.name || row.fullName || row.teacherName);
      if (!name) {
        errors.push({ row: rowNum, error: "Teacher name is required" });
        continue;
      }

      let email = cleanStr(row.email || row.teacherEmail).toLowerCase();
      if (!email) {
        const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, "");
        const rand = crypto.randomInt(100, 999);
        email = `${cleanName}${rand}@${school.code.toLowerCase()}.teacher.local`;
      }

      // Check unique email
      const existing = await User.findOne({ schoolId: school._id, email });
      if (existing) {
        const rand = crypto.randomInt(1000, 9999);
        email = `${email.split("@")[0]}_${rand}@${email.split("@")[1] || "teacher.local"}`;
      }

      const phone = cleanStr(row.phone || row.contact);
      const subject = cleanStr(row.subject);
      const designation = cleanStr(row.designation || "Teacher");
      const department = cleanStr(row.department);
      const employeeNo = cleanStr(row.employeeNo) || `EMP-${crypto.randomInt(10000, 99999)}`;
      const grNumber = await generateGRNumber(school, campus);
      const qrCode = generateUniqueQrString();
      const tempPassword = DEFAULT_USER_PASSWORD;

      const teacher = await User.create({
        name,
        email,
        phone,
        role: "teacher",
        schoolId: school._id,
        campusId: campus._id,
        employeeNo,
        subject,
        designation,
        department,
        isActive: row.status !== "inactive",
        grNumber,
        qrCode,
        mustChangePassword: env.forcePasswordChangeOnCreate,
        password: tempPassword,
      });

      successfulTeachers.push(publicUser(teacher));
    } catch (err) {
      errors.push({
        row: rowNum,
        name: row.name || "Unknown",
        error: err.message || "Failed to create teacher",
      });
    }
  }

  return {
    total: rows.length,
    imported: successfulTeachers.length,
    failed: errors.length,
    teachers: successfulTeachers,
    errors,
  };
};

module.exports = {
  bulkImportStudents,
  bulkImportTeachers,
};
