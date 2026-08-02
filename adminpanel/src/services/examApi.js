/** Exams resource — schedules, results overview, publish toggle and merit lists. */
import { apiPath, ok } from "./apiClient";
const EXAMS_BASE = apiPath("/exams");
import { exams, examResults, students, classes, nextId } from "@/utils/seedData";
import { percent } from "@/utils/formatters";
import { gradeForPercentage, pointsForGrade } from "@/utils/constants";
const decorateExam = (e) => ({
  ...e,
  resultCount: examResults.filter((r) => r.examId === e.id).length,
  classNames: classes.map((c) => c.name),
});
const decorateResult = (r) => {
  const s = students.find((x) => x.id === r.studentId);
  return {
    ...r,
    studentName: s?.name ?? "Unknown",
    rollNo: s?.rollNo ?? "—",
    className: classes.find((c) => c.id === s?.classId)?.name ?? "—",
    pct: percent(r.marks, r.maxMarks),
    grade: gradeForPercentage(percent(r.marks, r.maxMarks)),
  };
};
export const examApi = {
  async getExams() {
    return ok(exams.map(decorateExam), "Exams loaded");
  },
  async createExam(payload) {
    const record = { ...payload, id: nextId("e") };
    exams.push(record);
    return ok(record, "Exam created");
  },
  async updateExam(id, patch) {
    const idx = exams.findIndex((e) => e.id === id);
    if (idx === -1) return ok(null, "Exam not found");
    exams[idx] = { ...exams[idx], ...patch };
    return ok(exams[idx], "Exam updated");
  },
  async deleteExam(id) {
    const idx = exams.findIndex((e) => e.id === id);
    if (idx > -1) exams.splice(idx, 1);
    return ok(id, "Exam deleted");
  },
  async setPublished(id, published) {
    return examApi.updateExam(id, { published });
  },
  /** All result rows for an exam, optionally filtered by class. */
  async getResults(examId, classId) {
    let list = examResults.filter((r) => r.examId === examId).map(decorateResult);
    if (classId && classId !== "all")
      list = list.filter((r) => r.className === classes.find((c) => c.id === classId)?.name);
    return ok(list, "Results loaded");
  },
  /** Subjects with marks for a single student across an exam (report card). */
  async getStudentReport(examId, studentId) {
    return ok(
      examResults
        .filter((r) => r.examId === examId && r.studentId === studentId)
        .map(decorateResult),
      "Report loaded",
    );
  },
  async updateResult(id, marks) {
    const idx = examResults.findIndex((r) => r.id === id);
    if (idx === -1) return ok(null, "Result not found");
    examResults[idx] = { ...examResults[idx], marks };
    return ok(decorateResult(examResults[idx]), "Marks updated");
  },
  /** Ranked list of students for a class + exam by average percentage. */
  async getMeritList(examId, classId) {
    const rows = await this.getResults(examId, classId);
    const byStudent = new Map();
    rows.data.forEach((r) => {
      byStudent.set(r.studentId, [...(byStudent.get(r.studentId) ?? []), r]);
    });
    const ranked = [...byStudent.entries()].map(([studentId, list]) => {
      const avgPct = Math.round(list.reduce((s, r) => s + r.pct, 0) / Math.max(1, list.length));
      const grade = gradeForPercentage(avgPct);
      const s = students.find((x) => x.id === studentId);
      return {
        studentId,
        name: s?.name ?? "Unknown",
        rollNo: s?.rollNo ?? "—",
        className: classes.find((c) => c.id === s?.classId)?.name ?? "—",
        avgPct,
        grade,
        gpa: Math.round(pointsForGrade(grade) * 100) / 100,
      };
    });
    ranked.sort((a, b) => b.avgPct - a.avgPct);
    return ok(
      ranked.map((r, i) => ({ ...r, rank: i + 1 })),
      "Merit list loaded",
    );
  },
};
