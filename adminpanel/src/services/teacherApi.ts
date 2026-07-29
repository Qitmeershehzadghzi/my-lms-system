/** Teachers resource — list/filter/CRUD over mock data. */
import { ok, type ApiResponse } from "./apiClient";
import { classes, teachers, nextId, type Teacher } from "@/utils/seedData";

export interface TeacherWithClasses extends Teacher {
  classNames: string[];
}

const decorate = (t: Teacher): TeacherWithClasses => ({
  ...t,
  classNames: t.classIds.map((id) => classes.find((c) => c.id === id)?.name ?? "—"),
});

export const teacherApi = {
  async getTeachers(filters?: { classId?: string; status?: string; search?: string }): Promise<
    ApiResponse<TeacherWithClasses[]>
  > {
    let list = teachers.map(decorate);
    if (filters?.classId && filters.classId !== "all")
      list = list.filter((t) => t.classIds.includes(filters.classId!));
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

  async createTeacher(payload: Omit<Teacher, "id" | "joinedAt" | "photo">): Promise<ApiResponse<Teacher>> {
    const record: Teacher = {
      ...payload,
      id: nextId("t"),
      joinedAt: new Date().toISOString().slice(0, 10),
      photo: null,
    };
    teachers.push(record);
    return ok(record, "Teacher added");
  },

  async updateTeacher(id: string, patch: Partial<Teacher>): Promise<ApiResponse<Teacher | null>> {
    const idx = teachers.findIndex((t) => t.id === id);
    if (idx === -1) return ok(null, "Teacher not found");
    teachers[idx] = { ...teachers[idx], ...patch };
    return ok(teachers[idx], "Teacher updated");
  },

  async deleteTeacher(id: string): Promise<ApiResponse<string>> {
    const idx = teachers.findIndex((t) => t.id === id);
    if (idx > -1) teachers.splice(idx, 1);
    return ok(id, "Teacher removed");
  },
};
