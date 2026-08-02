/**
 * Homework API — assignments with per-student submission workflow.
 * Mock data today; endpoints will live under `${API_BASE_URL}/homework`.
 */
import { apiPath, ok } from "./apiClient";
import { homework, classes, teachers, students } from "@/utils/mockData";

const HOMEWORK_BASE = apiPath("/homework");

/** Enriches a homework row with class/teacher names. */
const enrich = (hw) => ({
  ...hw,
  className: classes.find((c) => c.id === hw.classId)?.name ?? "",
  teacherName: teachers.find((t) => t.id === hw.teacherId)?.name ?? "",
});

/** All homework for a class. */
export async function forClass(classId) {
  return ok(homework.filter((h) => h.classId === classId).map(enrich));
}

/** Homework visible to a student, including their own submission status. */
export async function forStudent(studentId) {
  const student = students.find((s) => s.id === studentId);
  const items = homework
    .filter((h) => h.classId === student?.classId)
    .map((h) => {
      const mySubmission = h.submissions.find((s) => s.studentId === studentId) ?? {
        studentId,
        status: "pending",
      };
      return { ...enrich(h), mySubmission };
    });
  return ok(items);
}

/** Homework assigned by a teacher (for review / grading). */
export async function forTeacher(teacherId) {
  return ok(homework.filter((h) => h.teacherId === teacherId).map(enrich));
}

/** Count of ungraded / pending submissions across a teacher's homework. */
export async function pendingCountFor(teacherId) {
  const items = homework.filter((h) => h.teacherId === teacherId);
  const pending = items.reduce(
    (sum, h) => sum + h.submissions.filter((s) => s.status === "pending").length,
    0,
  );
  return ok(pending);
}

/** Post a new homework item (mock — mutates the in-memory array). */
export async function postHomework(item) {
  const created = {
    id: `hw${homework.length + 1}`,
    assignedAt: new Date().toISOString().slice(0, 10),
    submissions: students
      .filter((s) => s.classId === item.classId)
      .map((s) => ({
        studentId: s.id,
        status: "pending",
      })),
    ...item,
  };
  homework.unshift(created);
  return ok(enrich(created), "Homework posted");
}

/** Student submits their homework (mock file upload). */
export async function submitHomework(homeworkId, studentId, fileName) {
  const hw = homework.find((h) => h.id === homeworkId);
  const sub = hw?.submissions.find((s) => s.studentId === studentId);
  if (!hw || !sub) return { success: false, data: null, message: "Homework not found" };
  sub.status = "submitted";
  sub.submittedAt = new Date().toISOString().slice(0, 10);
  sub.fileName = fileName || `${studentId}-submission.pdf`;
  return ok(sub, "Homework submitted");
}

/** Teacher grades a submission with feedback. */
export async function gradeSubmission(homeworkId, studentId, grade, feedback) {
  const hw = homework.find((h) => h.id === homeworkId);
  const sub = hw?.submissions.find((s) => s.studentId === studentId);
  if (!hw || !sub) return { success: false, data: null, message: "Submission not found" };
  sub.status = "graded";
  sub.grade = grade;
  sub.feedback = feedback || "";
  sub.gradedAt = new Date().toISOString().slice(0, 10);
  return ok(sub, "Grade saved");
}

/** Submissions for one homework item, enriched with student names. */
export async function submissionsFor(homeworkId) {
  const hw = homework.find((h) => h.id === homeworkId);
  if (!hw) return ok([]);
  const rows = hw.submissions.map((s) => {
    const student = students.find((st) => st.id === s.studentId);
    return { ...s, studentName: student?.name ?? "", rollNo: student?.rollNo ?? "" };
  });
  return ok(rows);
}
