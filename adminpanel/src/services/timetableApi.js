/** Timetable resource — weekly schedule builder per class. */
import { apiPath, ok } from "./apiClient";
const TIMETABLE_BASE = apiPath("/timetable");
import { timetable, teachers, nextId } from "@/utils/seedData";
import { SUBJECTS, WEEK_DAYS } from "@/utils/constants";
const decorate = (s) => ({
  ...s,
  teacherName: teachers.find((t) => t.id === s.teacherId)?.name ?? "—",
});
export const timetableApi = {
  async getTimetable(classId) {
    let list = timetable.map(decorate);
    if (classId && classId !== "all") list = list.filter((t) => t.classId === classId);
    list.sort((a, b) => WEEK_DAYS.indexOf(a.day) - WEEK_DAYS.indexOf(b.day) || a.period - b.period);
    return ok(list, "Timetable loaded");
  },
  async saveSlot(payload) {
    const existing = timetable.find(
      (t) => t.classId === payload.classId && t.day === payload.day && t.period === payload.period,
    );
    if (existing) {
      Object.assign(existing, payload);
      return ok(existing, "Slot updated");
    }
    const record = { ...payload, id: nextId("tt") };
    timetable.push(record);
    return ok(record, "Slot added");
  },
  async getSubjectOptions() {
    return ok([...SUBJECTS], "Subjects loaded");
  },
};
