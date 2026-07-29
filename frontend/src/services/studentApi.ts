import { ok, type ApiResponse } from "./http";
import { students, type User } from "@/utils/mockData";

export async function listStudents(): Promise<ApiResponse<User[]>> {
  return ok(students);
}

export async function getStudent(id: string): Promise<ApiResponse<User | null>> {
  return ok(students.find((s) => s.id === id) ?? null);
}

export async function studentsInClass(classId: string): Promise<ApiResponse<User[]>> {
  return ok(students.filter((s) => s.classId === classId));
}
