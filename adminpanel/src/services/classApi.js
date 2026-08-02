/** Classes resource — CRUD over mock data with roster support. */
import { apiPath, ok } from "./apiClient";
const CLASSES_BASE = apiPath("/classes");
import { classes, students, teachers, nextId } from "@/utils/seedData";
const decorate = (c) => ({
  ...c,
  studentCount: students.filter((s) => s.classId === c.id).length,
  teacherNames: c.teacherIds.map((id) => teachers.find((t) => t.id === id)?.name).filter(Boolean),
});
export const classApi = {
  async getClasses() {
    return ok(classes.map(decorate), "Classes loaded");
  },
  async getClass(id) {
    const c = classes.find((x) => x.id === id);
    return ok(c ? decorate(c) : null, c ? "Class loaded" : "Class not found");
  },
  /** Students enrolled in a class (for rosters). */
  async getRoster(classId) {
    return ok(
      students.filter((s) => s.classId === classId),
      "Roster loaded",
    );
  },
  async createClass(payload) {
    const record = {
      ...payload,
      id: nextId("c"),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    classes.push(record);
    return ok(record, "Class created");
  },
  async updateClass(id, patch) {
    const idx = classes.findIndex((c) => c.id === id);
    if (idx === -1) return ok(null, "Class not found");
    classes[idx] = { ...classes[idx], ...patch };
    return ok(classes[idx], "Class updated");
  },
  async deleteClass(id) {
    const idx = classes.findIndex((c) => c.id === id);
    if (idx > -1) classes.splice(idx, 1);
    return ok(id, "Class deleted");
  },
};
