import { ok, type ApiResponse } from "./http";
import { classes, teachers, type ClassInfo, type User } from "@/utils/mockData";

export async function listClasses(): Promise<ApiResponse<ClassInfo[]>> {
  return ok(classes);
}

export async function getClass(id: string): Promise<ApiResponse<ClassInfo | null>> {
  return ok(classes.find((c) => c.id === id) ?? null);
}

export async function classesForTeacher(teacherId: string): Promise<ApiResponse<ClassInfo[]>> {
  const t = teachers.find((t) => t.id === teacherId);
  const ids = t?.classIds ?? [];
  return ok(classes.filter((c) => ids.includes(c.id)));
}

export async function teacherFor(classId: string): Promise<ApiResponse<User | null>> {
  const c = classes.find((c) => c.id === classId);
  return ok(teachers.find((t) => t.id === c?.teacherId) ?? null);
}
