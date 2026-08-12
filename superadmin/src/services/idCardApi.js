/**
 * ID Card API — fetches backend-generated ID card JSON.
 * Role-specific endpoints all return { success, data: cardData }.
 */
import { apiFetch } from "./apiClient";

export const idCardApi = {
  getStudentCard(id) {
    return apiFetch(`/students/${id}/id-card`);
  },
  getTeacherCard(id) {
    return apiFetch(`/teachers/${id}/id-card`);
  },
  getParentCard(id) {
    return apiFetch(`/parents/${id}/id-card`);
  },
  getPrincipalCard(id) {
    return apiFetch(`/principals/${id}/id-card`);
  },
};
