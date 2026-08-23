/**
 * Utility functions for generating templates, parsing CSV/Excel files,
 * and normalizing headers for Student and Teacher bulk import.
 */

// Header mappings for students (including typical Google Form question headers)
const STUDENT_HEADER_MAP = {
  name: ["fullname", "name", "studentname", "full_name", "student_name", "student", "nameofstudent", "studentfullname", "studentsname", "candidatefullname"],
  email: ["email", "studentemail", "student_email", "mail", "emailaddress"],
  phone: ["phone", "phonenumber", "contact", "studentphone", "mobile", "cell", "contactnumber", "studentcontact", "studentphonenumber"],
  class: ["class", "classname", "class_name", "grade", "standard", "currentclass", "admissionclass", "enrolledclass", "whichclass"],
  section: ["section", "sec"],
  gender: ["gender", "sex"],
  guardian: ["guardian", "fathername", "father_name", "fathersname", "guardianname", "parentname", "parent_name", "parent", "fatherguardiansname", "fatherorguardianname", "fatherguardianname", "fatherguardian"],
  parentPhone: ["parentphone", "parent_phone", "fatherphone", "father_phone", "guardianphone", "guardian_phone", "emergencyphone", "parentscontact", "parentscontactnumber", "fatherscontact", "parentsphonenumber", "whatsappnumber", "guardianphone"],
  parentEmail: ["parentemail", "parent_email", "fatheremail", "father_email", "guardianemail", "parentsemail"],
  address: ["address", "residentialaddress", "city", "homeaddress"],
};

// Header mappings for teachers
const TEACHER_HEADER_MAP = {
  name: ["fullname", "name", "teachername", "full_name", "teacher_name", "teacher", "nameoffaculty", "facultyname"],
  email: ["email", "teacheremail", "teacher_email", "mail", "emailaddress"],
  phone: ["phone", "phonenumber", "contact", "teacherphone", "mobile", "cell", "contactnumber"],
  subject: ["subject", "specialization", "teaching_subject", "subject_name", "teachingsubject"],
  designation: ["designation", "role", "post", "title"],
  department: ["department", "dept"],
  employeeNo: ["employeeno", "employee_no", "empid", "emp_id", "empno"],
};

const normalizeKey = (key) =>
  String(key || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const mapRowToNormalized = (rawRow, headerMap) => {
  const normalized = {};
  for (const [canonicalKey, aliases] of Object.entries(headerMap)) {
    for (const [rawKey, rawVal] of Object.entries(rawRow)) {
      const cleanRawKey = normalizeKey(rawKey);
      if (aliases.includes(cleanRawKey) || cleanRawKey === canonicalKey.toLowerCase()) {
        normalized[canonicalKey] = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : "";
        break;
      }
    }
  }
  return normalized;
};

/**
 * Validate a student row
 */
export const validateStudentRow = (row, index) => {
  const errors = [];
  if (!row.name) errors.push("Student Name is required");
  if (!row.guardian && !row.parentPhone && !row.parentEmail) {
    errors.push("At least Father/Guardian Name or Parent Phone is required");
  }

  return {
    rowNumber: index + 1,
    data: row,
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validate a teacher row
 */
export const validateTeacherRow = (row, index) => {
  const errors = [];
  if (!row.name) errors.push("Teacher Name is required");
  if (!row.email && !row.phone) errors.push("Email or Phone is required");

  return {
    rowNumber: index + 1,
    data: row,
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Parse CSV text into array of raw objects
 */
export const parseCsvText = (text) => {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  // Parse header line respecting quotes
  const parseLine = (line) => {
    const values = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === "," && !inQuotes) {
        values.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    return values;
  };

  const headers = parseLine(lines[0]);
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseLine(lines[i]);
    if (values.every((v) => !v)) continue; // skip empty rows
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] || "";
    });
    rows.push(row);
  }

  return rows;
};

/**
 * Parses File (.xlsx, .xls, or .csv)
 */
export const parseUploadedFile = async (file, type = "student") => {
  const fileName = file.name.toLowerCase();
  let rawRows = [];

  if (fileName.endsWith(".csv")) {
    const text = await file.text();
    rawRows = parseCsvText(text);
  } else {
    // Try to dynamically load xlsx if available
    try {
      const XLSX = await import("xlsx");
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
    } catch {
      throw new Error("Could not parse Excel file. Please export/save as CSV and upload.");
    }
  }

  const headerMap = type === "student" ? STUDENT_HEADER_MAP : TEACHER_HEADER_MAP;
  const validateFn = type === "student" ? validateStudentRow : validateTeacherRow;

  const normalizedRows = rawRows.map((r) => mapRowToNormalized(r, headerMap));
  const validatedRows = normalizedRows.map((r, i) => validateFn(r, i));

  return {
    rawRows,
    normalizedRows,
    validatedRows,
    totalCount: validatedRows.length,
    validCount: validatedRows.filter((r) => r.isValid).length,
    invalidCount: validatedRows.filter((r) => !r.isValid).length,
  };
};

/**
 * Downloads a sample template CSV
 */
export const downloadSampleTemplate = (type = "student") => {
  if (type === "student") {
    const headers = [
      "Full Name*",
      "Email",
      "Phone",
      "Class*",
      "Section",
      "Gender",
      "Father/Guardian Name*",
      "Parent Email",
      "Parent Phone*",
      "Address",
    ];
    const sampleRows = [
      ["Ali Ahmed", "ali@example.com", "03001234567", "Class 9", "A", "Male", "Ahmed Khan", "ahmed.k@example.com", "03009876543", "Gulshan-e-Iqbal, Karachi"],
      ["Fatima Noor", "", "03121234567", "Class 10", "B", "Female", "Muhammad Noor", "noor@example.com", "03129876543", "F-10/2, Islamabad"],
      ["Hamza Tariq", "hamza@example.com", "03331234567", "Class 8", "A", "Male", "Tariq Mehmood", "", "03339876543", "Model Town, Lahore"],
    ];

    const csvContent = [
      headers.join(","),
      ...sampleRows.map((r) => r.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "students_bulk_import_template.csv";
    link.click();
    URL.revokeObjectURL(url);
  } else {
    const headers = [
      "Full Name*",
      "Email*",
      "Phone*",
      "Subject",
      "Designation",
      "Department",
      "Employee No",
    ];
    const sampleRows = [
      ["Sir Usman Ali", "usman.ali@school.edu", "03001122334", "Mathematics", "Senior Teacher", "Science", "EMP-1001"],
      ["Miss Ayesha Khan", "ayesha.khan@school.edu", "03121122334", "English", "Lecturer", "Humanities", "EMP-1002"],
      ["Sir Bilal Tariq", "bilal.tariq@school.edu", "03331122334", "Physics", "Head of Dept", "Science", "EMP-1003"],
    ];

    const csvContent = [
      headers.join(","),
      ...sampleRows.map((r) => r.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "teachers_bulk_import_template.csv";
    link.click();
    URL.revokeObjectURL(url);
  }
};
