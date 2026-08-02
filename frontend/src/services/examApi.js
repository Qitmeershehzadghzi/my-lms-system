/**
 * Exam API — exam listings, results, marks entry and report-card helpers.
 * Mock data today; endpoints will live under `${API_BASE_URL}/exams`.
 */
import { apiPath, ok } from "./apiClient";
import { exams, examResults, teachers } from "@/utils/mockData";
import { gradeForPercentage, pointsForGrade } from "@/utils/constants";

const EXAMS_BASE = apiPath("/exams");

export async function listExams() {
  return ok(exams);
}

/** Subject-wise results for a student, enriched with exam + teacher info. */
export async function resultsForStudent(studentId) {
  const rows = examResults
    .filter((r) => r.studentId === studentId)
    .map((r) => {
      const exam = exams.find((e) => e.id === r.examId);
      const pct = Math.round((r.marks / r.maxMarks) * 100);
      return {
        ...r,
        examName: exam?.name ?? "",
        examTerm: exam?.term ?? "",
        examDate: exam?.date ?? "",
        teacherName: teachers.find((t) => t.id === r.teacherId)?.name ?? "",
        percentage: pct,
        grade: gradeForPercentage(pct),
      };
    });
  return ok(rows);
}

/** Raw marks rows for a class (marks entry screen) — optionally per exam. */
export async function forClass(classId, examId) {
  return ok(examResults.filter((r) => r.classId === classId && (!examId || r.examId === examId)));
}

/** Upsert marks rows from the Enter Marks screen. */
export async function saveMarks(entries) {
  entries.forEach((e) => {
    const idx = examResults.findIndex(
      (r) => r.examId === e.examId && r.studentId === e.studentId && r.subject === e.subject,
    );
    if (idx >= 0) examResults[idx] = { ...examResults[idx], ...e };
    else examResults.push({ id: `r${examResults.length + 1}`, ...e });
  });
  return ok(entries.length, `${entries.length} marks saved`);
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
      list.reduce((sum, r) => sum + r.percentage, 0) / (list.length || 1),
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
