/** Students resource — list/filter/CRUD over mock data. */
import { apiPath, ok } from "./apiClient";
const STUDENTS_BASE = apiPath("/students");
import { classes, parents, students, nextId } from "@/utils/seedData";
const decorate = (s) => ({
  ...s,
  className: classes.find((c) => c.id === s.classId)?.name ?? "Unassigned",
  parentName: parents.find((p) => p.id === s.parentId)?.name ?? s.guardian,
});
export const studentApi = {
  async getStudents(filters) {
    let list = students.map(decorate);
    if (filters?.classId && filters.classId !== "all")
      list = list.filter((s) => s.classId === filters.classId);
    if (filters?.status && filters.status !== "all")
      list = list.filter((s) => s.status === filters.status);
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.rollNo.toLowerCase().includes(q) ||
          s.guardian.toLowerCase().includes(q),
      );
    }
    return ok(list, "Students loaded");
  },
  async getStudent(id) {
    const s = students.find((x) => x.id === id);
    return ok(s ? decorate(s) : null, s ? "Student loaded" : "Student not found");
  },
  async createStudent(payload) {
    const record = {
      ...payload,
      id: nextId("s"),
      joinedAt: new Date().toISOString().slice(0, 10),
      photo: null,
    };
    students.push(record);
    return ok(record, "Student added");
  },
  async updateStudent(id, patch) {
    const idx = students.findIndex((s) => s.id === id);
    if (idx === -1) return ok(null, "Student not found");
    students[idx] = { ...students[idx], ...patch };
    return ok(students[idx], "Student updated");
  },
  async deleteStudent(id) {
    const idx = students.findIndex((s) => s.id === id);
    if (idx > -1) students.splice(idx, 1);
    return ok(id, "Student removed");
  },
};
