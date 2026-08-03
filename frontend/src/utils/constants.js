/**
 * App-wide constants — institute placeholder branding, roles, subjects and
 * status helpers. Swap INSTITUTE values for real school details later.
 */
export const INSTITUTE = {
  name: "[School Name]",
  tagline: "Learning · Growth · Excellence",
  motto: "Learn today, lead tomorrow",
  address: "1 Education Way, Knowledge City",
  email: "info@school.edu",
  phone: "+1 (555) 010-2000",
};

/** The three roles served by this portal. */
export const ROLES = {
  student: { label: "Student", home: "/student/dashboard" },
  teacher: { label: "Teacher", home: "/teacher/dashboard" },
  parent: { label: "Parent", home: "/parent/dashboard" },
};

/** Returns the home route for a given role (used for auth redirects). */
export function homeForRole(role) {
  return ROLES[role]?.home ?? "/login";
}

/** Attendance status → tailwind color token. */
export const STATUS_COLORS = {
  present: "text-success",
  late: "text-warning",
  absent: "text-destructive",
};

/** Content file categories. */
export const CONTENT_TYPES = {
  notes: { label: "Notes" },
  book: { label: "Book" },
  paper: { label: "Past Paper" },
};

/** Homework submission statuses. */
export const HOMEWORK_STATUS = {
  pending: { label: "Pending", variant: "warning" },
  submitted: { label: "Submitted", variant: "default" },
  graded: { label: "Graded", variant: "success" },
};

/** Notice categories. */
export const NOTICE_CATEGORIES = {
  general: { label: "General" },
  exam: { label: "Examination" },
  fee: { label: "Fees" },
  event: { label: "Events" },
};

/** Grading scale used to compute grades and GPA from raw marks. */
export const GRADES = {
  "A+": { min: 90, points: 4.0 },
  A: { min: 80, points: 4.0 },
  "B+": { min: 70, points: 3.3 },
  B: { min: 60, points: 3.0 },
  C: { min: 50, points: 2.0 },
  D: { min: 40, points: 1.0 },
  F: { min: 0, points: 0.0 },
};

/** Returns the letter grade for a percentage (0–100). */
export function gradeForPercentage(pct) {
  for (const [grade, { min }] of Object.entries(GRADES)) {
    if (pct >= min) return grade;
  }
  return "F";
}

/** Returns the 4.0-scale points for a letter grade. */
export function pointsForGrade(grade) {
  return GRADES[grade]?.points ?? 0;
}
