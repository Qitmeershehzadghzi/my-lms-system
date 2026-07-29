/** Classes resource — CRUD over mock data. */
import { ok, type ApiResponse } from "./apiClient";
import { classes, students, teachers, nextId, type ClassRecord } from "@/utils/seedData";

export interface ClassWithStats extends ClassRecord {
  studentCount: number;
  teacherNames: string[];
}

const decorate = (c: ClassRecord): ClassWithStats => ({
  ...c,
  studentCount: students.filter((s) => s.classId === c.id).length,
  teacherNames: c.teacherIds
    .map((id) => teachers.find((t) => t.id === id)?.name)
    .filter(Boolean) as string[],
});

export const classApi = {
  async getClasses(): Promise<ApiResponse<ClassWithStats[]>> {
    return ok(classes.map(decorate), "Classes loaded");
  },

  async getClass(id: string): Promise<ApiResponse<ClassWithStats | null>> {
    const c = classes.find((x) => x.id === id);
    return ok(c ? decorate(c) : null, c ? "Class loaded" : "Class not found");
  },

  async createClass(payload: Omit<ClassRecord, "id" | "createdAt">): Promise<ApiResponse<ClassRecord>> {
    const record: ClassRecord = { ...payload, id: nextId("c"), createdAt: new Date().toISOString().slice(0, 10) };
    classes.push(record);
    return ok(record, "Class created");
  },

  async updateClass(id: string, patch: Partial<ClassRecord>): Promise<ApiResponse<ClassRecord | null>> {
    const idx = classes.findIndex((c) => c.id === id);
    if (idx === -1) return ok(null, "Class not found");
    classes[idx] = { ...classes[idx], ...patch };
    return ok(classes[idx], "Class updated");
  },

  async deleteClass(id: string): Promise<ApiResponse<string>> {
    const idx = classes.findIndex((c) => c.id === id);
    if (idx > -1) classes.splice(idx, 1);
    return ok(id, "Class deleted");
  },
};
