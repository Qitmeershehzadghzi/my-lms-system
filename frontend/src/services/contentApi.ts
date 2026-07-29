import { ok, type ApiResponse } from "./http";
import { contentFiles, type ContentFile } from "@/utils/mockData";

export async function forClass(classId: string): Promise<ApiResponse<ContentFile[]>> {
  return ok(contentFiles.filter((f) => f.classId === classId));
}

export async function forTeacher(teacherId: string): Promise<ApiResponse<ContentFile[]>> {
  return ok(contentFiles.filter((f) => f.uploadedBy === teacherId));
}

export async function upload(file: Omit<ContentFile, "id" | "uploadedAt">): Promise<ApiResponse<ContentFile>> {
  const created: ContentFile = {
    ...file,
    id: `f${contentFiles.length + 1}`,
    uploadedAt: new Date().toISOString().slice(0, 10),
  };
  contentFiles.unshift(created);
  return ok(created, "File uploaded");
}
