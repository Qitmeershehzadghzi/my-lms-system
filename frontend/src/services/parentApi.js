/**
 * Parent API — parent profiles and their linked children.
 * Mock data today; endpoints will live under `${API_BASE_URL}/parents`.
 */
import { apiPath, ok } from "./apiClient";
import { parents, students } from "@/utils/mockData";

const PARENTS_BASE = apiPath("/parents");

export async function getParent(id) {
  return ok(parents.find((p) => p.id === id) ?? null);
}

/** All students linked to a parent (a parent may have multiple children). */
export async function childrenOf(parentId) {
  const parent = parents.find((p) => p.id === parentId);
  const ids = parent?.childIds ?? [];
  return ok(students.filter((s) => ids.includes(s.id)));
}
