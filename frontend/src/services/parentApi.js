/**
 * Parent API — parent profiles and their linked children.
 */
import { apiFetch } from "./apiClient";

export async function listParents() {
  return apiFetch("/parents");
}

export async function getParent(id) {
  return apiFetch(`/parents/${id}`);
}

/** All students linked to a parent (a parent may have multiple children). */
export async function childrenOf(parentId) {
  return apiFetch(`/parents/${parentId}/children`);
}

export async function createParent(data) {
  return apiFetch("/parents", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateParent(id, data) {
  return apiFetch(`/parents/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteParent(id) {
  return apiFetch(`/parents/${id}`, {
    method: "DELETE",
  });
}
