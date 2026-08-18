/**
 * App-wide constants: institute identity, roles, enums and option lists.
 * Keep all magic strings here so labels/options change in one place.
 */
export const INSTITUTE = {
  name: "Digitalize School System",
  tagline: "Knowledge · Growth · Excellence",
  address: "Knowledge City, Pakistan",
  email: "info@digitalize.school.pk",
  phone: "+92 42 35890000",
};
export const ADMIN_ROLES = ["Admin", "Principal"];
export const ROLES = {
  admin: { label: "Admin", home: "/dashboard" },
  principal: { label: "Principal", home: "/dashboard" },
};
export const ATTENDANCE_STATUS = ["present", "late", "absent"];
export const PERSON_TYPES = ["student", "teacher", "staff"];
export const STUDENT_STATUS = ["active", "inactive"];
export const CONTENT_TYPES = ["notes", "paper", "book"];
export const CONTENT_APPROVAL = ["pending", "approved", "rejected"];
export const SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "History",
  "Computer Science",
  "Physical Education",
];
export const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
export const FEE_TERMS = ["Term 1", "Term 2"];
export const FEE_STATUS = ["paid", "partial", "due"];
export const NOTICE_CATEGORIES = ["general", "exam", "fee", "event"];
export const LEAVE_TYPES = ["casual", "sick", "annual"];
export const LEAVE_STATUS = ["pending", "approved", "rejected"];
/** Grading scale used to compute grades and rank students. */
export const GRADES = {
  "A+": { min: 90, points: 4.0 },
  A: { min: 80, points: 4.0 },
  "B+": { min: 70, points: 3.3 },
  B: { min: 60, points: 3.0 },
  C: { min: 50, points: 2.0 },
  D: { min: 40, points: 1.0 },
  F: { min: 0, points: 0.0 },
};
/** Letter grade for a percentage (0–100). */
export function gradeForPercentage(pct) {
  for (const [grade, { min }] of Object.entries(GRADES)) {
    if (pct >= min) return grade;
  }
  return "F";
}
/** 4.0-scale points for a letter grade. */
export function pointsForGrade(grade) {
  return GRADES[grade]?.points ?? 0;
}
