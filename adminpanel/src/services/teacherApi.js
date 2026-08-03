/** Teachers resource — list/filter/CRUD over mock data. */
import { apiPath, ok } from "./apiClient";
const TEACHERS_BASE = apiPath("/teachers");
import { classes, teachers, nextId } from "@/utils/seedData";
const decorate = (t) => ({
  ...t,
  classNames: t.classIds.map((id) => classes.find((c) => c.id === id)?.name ?? "—"),
});
export const teacherApi = {
  async getTeachers(filters) {
    let list = teachers.map(decorate);
    if (filters?.classId && filters.classId !== "all")
      list = list.filter((t) => t.classIds.includes(filters.classId));
    if (filters?.status && filters.status !== "all")
      list = list.filter((t) => t.status === filters.status);
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (t) => t.name.toLowerCase().includes(q) || t.employeeNo.toLowerCase().includes(q),
      );
    }
    return ok(list, "Teachers loaded");
  },
  async createTeacher(payload) {
    const record = {
      ...payload,
      id: nextId("t"),
      joinedAt: new Date().toISOString().slice(0, 10),
      photo: null,
    };
    teachers.push(record);
    return ok(record, "Teacher added");
  },
  async updateTeacher(id, patch) {
    const idx = teachers.findIndex((t) => t.id === id);
    if (idx === -1) return ok(null, "Teacher not found");
    teachers[idx] = { ...teachers[idx], ...patch };
    return ok(teachers[idx], "Teacher updated");
  },
  async deleteTeacher(id) {
    const idx = teachers.findIndex((t) => t.id === id);
    if (idx > -1) teachers.splice(idx, 1);
    return ok(id, "Teacher removed");
  },
};
