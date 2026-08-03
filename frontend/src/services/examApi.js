/**
 * Exam API — exam listings, results, marks entry and report-card helpers.
 */
import { apiFetch } from "./apiClient";
import { pointsForGrade } from "@/utils/constants";

export async function listExams() {
  return apiFetch("/exams");
}

/** Subject-wise results for a student, enriched with exam + teacher info. */
export async function resultsForStudent(studentId) {
  return apiFetch(`/exams/results/for-student/${studentId}`);
}

/** Raw marks rows for a class (marks entry screen) — optionally per exam. */
export async function forClass(classId, examId) {
  const params = new URLSearchParams();
  if (classId) params.append("classId", classId);
  if (examId) params.append("examId", examId);
  const query = params.toString();
  return apiFetch(`/exams/results/for-class${query ? `?${query}` : ""}`);
}

/** Upsert marks rows from the Enter Marks screen. */
export async function saveMarks(entries) {
  return apiFetch("/exams/results", {
    method: "POST",
    body: JSON.stringify(entries),
  });
}

/**
 * Builds a report card (per exam) for a student:
 * { examId, examName, rows, averagePct, gpa, gradeCounts }
 */
export function reportCardFor(rows) {
  const byExam = new Map();
  rows.forEach((r) => {
    if (!byExam.has(r.examId)) byExam.set(r.examId, []);
    byExam.get(r.examId).push(r);
  });
  return [...byExam.entries()].map(([examId, list]) => {
    const averagePct = Math.round(
      list.reduce((sum, r) => sum + (r.percentage ?? r.pct ?? 0), 0) / (list.length || 1),
    );
    const gpa = list.reduce((sum, r) => sum + pointsForGrade(r.grade), 0) / (list.length || 1);
    return {
      examId,
      examName: list[0]?.examName ?? "",
      examTerm: list[0]?.examTerm ?? "",
      examDate: list[0]?.examDate ?? "",
      rows: list,
      averagePct,
      gpa: Number(gpa.toFixed(2)),
    };
  });
}
