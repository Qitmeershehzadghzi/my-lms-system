/**
 * Weak-Topic API — AI weak-topic reports (student / parent / teacher views).
 */
import { apiFetch } from "./apiClient";

export const weakTopicApi = {
  /** Student — own latest report. */
  getMyReport: () => apiFetch("/weak-topics/mine"),

  /** Parent — latest report of one of their linked children. */
  getChildReport: (studentId) => apiFetch(`/weak-topics/child/${studentId}`),

  /** Staff — latest report of any student in scope. */
  getStudentReport: (studentId) => apiFetch(`/weak-topics/student/${studentId}`),

  /** Staff — whole-class weakness overview. */
  getClassOverview: (classId) => apiFetch(`/weak-topics/class/${classId}`),

  /**
   * Staff — generate (and optionally notify the parent of) a report.
   * @param {string} studentId
   * @param {{ examIds?: string[], notify?: boolean }} payload
   */
  generateReport: (studentId, payload = {}) =>
    apiFetch(`/weak-topics/student/${studentId}/generate`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
