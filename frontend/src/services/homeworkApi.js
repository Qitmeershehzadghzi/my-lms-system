/**
 * Homework API — assignments with per-student submission workflow.
 */
import { apiFetch } from "./apiClient";

/** All homework for a class. */
export async function forClass(classId) {
  return apiFetch(`/homework/for-class/${classId}`);
}

/** Homework visible to a student, including their own submission status. */
export async function forStudent(studentId) {
  return apiFetch(`/homework/for-student/${studentId}`);
}

/** Homework assigned by a teacher (for review / grading). */
export async function forTeacher(teacherId) {
  return apiFetch(`/homework/for-teacher/${teacherId}`);
}

/** Count of ungraded / pending submissions across a teacher's homework. */
export async function pendingCountFor(teacherId) {
  const res = await forTeacher(teacherId);
  if (!res?.success || !Array.isArray(res.data)) {
    return { success: true, data: 0, message: "OK" };
  }
  const pending = res.data.reduce(
    (sum, h) => sum + (h.submissions ? h.submissions.filter((s) => s.status === "pending").length : 0),
    0
  );
  return { success: true, data: pending, message: "OK" };
}

/** Post a new homework item. */
export async function postHomework(item) {
  return apiFetch("/homework", {
    method: "POST",
    body: JSON.stringify(item),
  });
}

/** Student submits their homework. */
export async function submitHomework(homeworkId, studentId, fileName) {
  return apiFetch(`/homework/${homeworkId}/submit`, {
    method: "POST",
    body: JSON.stringify({ studentId, fileName }),
  });
}

/** Teacher grades a submission with feedback. */
export async function gradeSubmission(homeworkId, studentId, grade, feedback) {
  return apiFetch(`/homework/${homeworkId}/grade`, {
    method: "PUT",
    body: JSON.stringify({ studentId, grade, feedback }),
  });
}

/** Submissions for one homework item, enriched with student names. */
export async function submissionsFor(homeworkId) {
  return apiFetch(`/homework/${homeworkId}/submissions`);
}
