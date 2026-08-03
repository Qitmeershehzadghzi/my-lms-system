/**
 * Content API — uploaded materials per class.
 * Mock data today; endpoints will live under `${API_BASE_URL}/content`.
 */
import { apiPath, ok } from "./apiClient";

const CONTENT_BASE = apiPath("/content");
import { contentFiles } from "@/utils/mockData";

export async function forClass(classId) {
  return ok(contentFiles.filter((f) => f.classId === classId));
}

export async function forTeacher(teacherId) {
  return ok(contentFiles.filter((f) => f.uploadedBy === teacherId));
}

export async function upload(file) {
  const created = {
    ...file,
    id: `f${contentFiles.length + 1}`,
    uploadedAt: new Date().toISOString().slice(0, 10),
  };
  contentFiles.unshift(created);
  return ok(created, "File uploaded");
}
