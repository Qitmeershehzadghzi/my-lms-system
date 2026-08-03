/** Parents resource — list/filter/CRUD over mock data with child links. */
import { apiPath, ok } from "./apiClient";
const PARENTS_BASE = apiPath("/parents");
import { parents, students, nextId } from "@/utils/seedData";
const decorate = (p) => ({
  ...p,
  children: p.childIds
    .map((id) => students.find((s) => s.id === id))
    .filter(Boolean)
    .map((s) => ({
      id: s.id,
      name: s.name,
      rollNo: s.rollNo,
      className: s.classId,
    })),
});
export const parentApi = {
  async getParents(filters) {
    let list = parents.map(decorate);
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          p.children.some((c) => c.name.toLowerCase().includes(q)),
      );
    }
    return ok(list, "Parents loaded");
  },
  async createParent(payload) {
    const record = { ...payload, id: nextId("p"), childIds: [], status: "active" };
    parents.push(record);
    return ok(record, "Parent added");
  },
  async updateParent(id, patch) {
    const idx = parents.findIndex((p) => p.id === id);
    if (idx === -1) return ok(null, "Parent not found");
    parents[idx] = { ...parents[idx], ...patch };
    return ok(parents[idx], "Parent updated");
  },
  async deleteParent(id) {
    const idx = parents.findIndex((p) => p.id === id);
    if (idx > -1) parents.splice(idx, 1);
    return ok(id, "Parent removed");
  },
};
