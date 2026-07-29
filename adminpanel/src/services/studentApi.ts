/** Students resource — list/filter/CRUD over mock data. */
import { ok, type ApiResponse } from "./apiClient";
import { classes, students, nextId, type Student } from "@/utils/seedData";

export interface StudentWithClass extends Student {
  className: string;
}

const decorate = (s: Student): StudentWithClass => ({
  ...s,
  className: classes.find((c) => c.id === s.classId)?.name ?? "Unassigned",
});

export const studentApi = {
  async getStudents(filters?: { classId?: string; status?: string; search?: string }): Promise<
    ApiResponse<StudentWithClass[]>
  > {
    let list = students.map(decorate);
    if (filters?.classId && filters.classId !== "all")
      list = list.filter((s) => s.classId === filters.classId);
    if (filters?.status && filters.status !== "all")
      list = list.filter((s) => s.status === filters.status);
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter((s) => s.name.toLowerCase().includes(q) || s.rollNo.toLowerCase().includes(q));
    }
    return ok(list, "Students loaded");
  },

  async getStudent(id: string): Promise<ApiResponse<StudentWithClass | null>> {
    const s = students.find((x) => x.id === id);
    return ok(s ? decorate(s) : null, s ? "Student loaded" : "Student not found");
  },

  async createStudent(payload: Omit<Student, "id" | "joinedAt" | "photo">): Promise<ApiResponse<Student>> {
    const record: Student = {
      ...payload,
      id: nextId("s"),
      joinedAt: new Date().toISOString().slice(0, 10),
      photo: null,
    };
    students.push(record);
    return ok(record, "Student added");
  },

  async updateStudent(id: string, patch: Partial<Student>): Promise<ApiResponse<Student | null>> {
    const idx = students.findIndex((s) => s.id === id);
    if (idx === -1) return ok(null, "Student not found");
    students[idx] = { ...students[idx], ...patch };
    return ok(students[idx], "Student updated");
  },

  async deleteStudent(id: string): Promise<ApiResponse<string>> {
    const idx = students.findIndex((s) => s.id === id);
    if (idx > -1) students.splice(idx, 1);
    return ok(id, "Student removed");
  },
};
