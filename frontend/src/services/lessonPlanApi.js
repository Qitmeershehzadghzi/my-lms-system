import { apiFetch } from "./apiClient";

export const lessonPlanApi = {
  async getLessonPlans(params) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/lesson-plans${q ? `?${q}` : ""}`);
  },
  async createLessonPlan(payload) {
    return apiFetch("/lesson-plans", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async deleteLessonPlan(id) {
    return apiFetch(`/lesson-plans/${id}`, {
      method: "DELETE",
    });
  },
};
