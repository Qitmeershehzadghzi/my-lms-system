import { apiFetch } from "./apiClient";
import { SUBJECTS } from "@/utils/constants";

export const timetableApi = {
  async getTimetable(classId) {
    if (!classId || classId === "all") {
      return { success: true, data: [] };
    }
    return apiFetch(`/timetable/for-class/${classId}`);
  },
  async saveSlot(payload) {
    return apiFetch("/timetable", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async getSubjectOptions() {
    return { success: true, data: [...SUBJECTS] };
  },
};

