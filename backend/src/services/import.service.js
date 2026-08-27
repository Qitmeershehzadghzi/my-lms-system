/**
 * ============================================================================
 * BULK IMPORT SERVICE (Students & Teachers)
 * ============================================================================
 * 
 * Purpose:
 * Handles high-speed bulk onboarding for Students and Teachers from:
 * 1. Uploaded CSV / Excel files (via the Admin Panel modal).
 * 2. Live Google Form / Google Sheet webhooks (real-time admissions).
 * 
 * Key Features:
 * - Atomic sequential GR Number generation (e.g. SCH01001, SCH01002).
 * - Automatic Class matching (or creation if the class doesn't exist).
 * - Strict Parent-Child Account Creation & Linking (Parents only see their children).
 * - Generates unique QR ID Card codes & default login credentials.
 */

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
 * Helper: Safely converts any value to a trimmed string.
 * Prevents 'undefined' or null values from breaking string methods.
 */
const cleanStr = (val) => (val !== undefined && val !== null ? String(val).trim() : "");

/**
 * Escapes special regex characters in a string so it can be safely used in
 * new RegExp() without unintended pattern matching.
 */
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Helper: Resolves or auto-creates a Class ID for a student row.
 * 
 * @param {ObjectId} schoolId - Target School ID
 * @param {ObjectId} campusId - Target Campus ID
 * @param {Object} row - Parsed student row data (e.g., { class: "10", section: "A" })
 * @param {Map} classCache - In-memory map to avoid repeated database lookups for the same class
 * @returns {Promise<ObjectId|null>} Resolved Class Document ID
 */
const resolveClassId = async (schoolId, campusId, row, classCache) => {
  const rawClass = cleanStr(row.classId || row.class || row.className || row.grade);
  const rawSection = cleanStr(row.section || "A").toUpperCase();

  if (!rawClass) return null;

  // 1. If the input is already a valid 24-character MongoDB ObjectId, return it directly
  if (/^[0-9a-fA-F]{24}$/.test(rawClass)) {
    return rawClass;
  }

  // 2. Check if we already found/created this class in the current import batch
  const cacheKey = `${campusId}_${rawClass.toLowerCase()}_${rawSection.toLowerCase()}`;
  if (classCache.has(cacheKey)) {
    return classCache.get(cacheKey);
  }

  // 3. Search database for an existing matching class in this campus
  const escapedClass = escapeRegex(rawClass);
  let classDoc = await Class.findOne({
    schoolId,
    campusId,
    $or: [
      { name: new RegExp(`^${escapedClass}$`, "i") },
      { grade: new RegExp(`^${escapedClass}$`, "i"), section: rawSection },
      { name: new RegExp(escapedClass, "i") },
    ],
  });

  // 4. If class does not exist yet, auto-create a standard class record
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
      // In case of race conditions during concurrent imports, find the newly created class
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
 * ============================================================================
 * BULK IMPORT STUDENTS
 * ============================================================================
 * 
 * Loops through each student row:
 * - Validates required fields (Name is mandatory).
 * - Assigns or creates Class, GR Number, and QR Code.
 * - Creates/Links Parent account and establishes the one-to-many relationship.
 * - Collects errors individually so one bad row doesn't break the entire batch.
 * 
 * @param {Object} params - { actor: User, campusId: String, rows: Array<Object> }
 * @returns {Promise<Object>} Summary { total, imported, failed, students, errors }
 */
const bulkImportStudents = async ({ actor, campusId, rows = [] }) => {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new ApiError(400, "Rows array is required and cannot be empty");
  }

  // Ensure user has permission for the specified campus (principals locked to their own campus)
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

  // Process each row sequentially to ensure atomic GR numbers and sibling linking
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    const rowNum = index + 1;

    try {
      // 1. Validate mandatory student name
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
      
      // 2. Generate a standard institutional email if none was provided
      let email = cleanStr(row.email || row.studentEmail).toLowerCase();
      if (!email) {
        const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, "");
        const rand = crypto.randomInt(100, 999);
        email = `${cleanName}${rand}@${school.code.toLowerCase()}.student.local`;
      }

      // Check if email already exists globally; append digits if necessary to avoid conflicts
      let existingUser = await User.findOne({ email });
      while (existingUser) {
        const rand = crypto.randomInt(100, 999);
        const namePart = email.split("@")[0];
        const domainPart = email.split("@")[1] || "student.local";
        email = `${namePart}${rand}@${domainPart}`;
        existingUser = await User.findOne({ email });
      }

      // 3. Resolve Class, GR Number, and QR String
      const assignedClassId = await resolveClassId(school._id, campus._id, row, classCache);
      const grNumber = await generateGRNumber(school, campus);
      const qrCode = generateUniqueQrString();
      const tempPassword = DEFAULT_USER_PASSWORD;

      // 4. Create the Student User record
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

      // 5. Create or Link Parent (enforces strict parent-child isolation)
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
          console.warn(`[BulkImport] Parent link warning on row ${rowNum}:`, parentErr.message);
        }
      }

      // 6. Record successfully created student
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
 * ============================================================================
 * BULK IMPORT TEACHERS
 * ============================================================================
 * 
 * Loops through each teacher row:
 * - Validates teacher name and contact details.
 * - Auto-generates official faculty email and default password.
 * - Assigns subject, department, and campus.
 * 
 * @param {Object} params - { actor: User, campusId: String, rows: Array<Object> }
 * @returns {Promise<Object>} Summary { total, imported, failed, teachers, errors }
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

      // Check unique email across the school
      const existingTeacher = await User.findOne({ schoolId: school._id, email });
      if (existingTeacher) {
        errors.push({ row: rowNum, error: `Email ${email} is already registered` });
        continue;
      }

      const phone = cleanStr(row.phone || row.contact || row.teacherPhone);
      const subject = cleanStr(row.subject || row.specialization);
      const designation = cleanStr(row.designation || "Teacher");
      const department = cleanStr(row.department || "Academic");
      const employeeNo = cleanStr(row.employeeNo || row.empId);
      const qrCode = generateUniqueQrString();
      const tempPassword = DEFAULT_USER_PASSWORD;

      const teacher = await User.create({
        name,
        email,
        phone,
        role: "teacher",
        schoolId: school._id,
        campusId: campus._id,
        designation,
        department,
        subject,
        employeeNo,
        isActive: row.status !== "inactive",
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
  resolveClassId,
};
