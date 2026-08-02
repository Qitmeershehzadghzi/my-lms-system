/** Notices resource — create/manage school-wide and class-specific announcements. */
import { apiPath, ok } from "./apiClient";
const NOTICES_BASE = apiPath("/notices");
import { classes, notices, nextId } from "@/utils/seedData";
import { NOTICE_CATEGORIES } from "@/utils/constants";
const decorate = (n) => ({
  ...n,
  audienceLabel:
    n.audience === "all"
      ? "All school"
      : (classes.find((c) => c.id === n.audience)?.name ?? "All school"),
});
export const noticeApi = {
  async getNotices(filters) {
    let list = notices.map(decorate);
    if (filters?.category && filters.category !== "all")
      list = list.filter((n) => n.category === filters.category);
    if (filters?.audience && filters.audience !== "all")
      list = list.filter((n) => n.audience === filters.audience);
    list.sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || (a.createdAt < b.createdAt ? 1 : -1),
    );
    return ok(list, "Notices loaded");
  },
  async createNotice(payload) {
    const record = {
      ...payload,
      id: nextId("n"),
      createdAt: new Date().toISOString(),
      pinned: false,
    };
    notices.unshift(record);
    return ok(record, "Notice published");
  },
  async updateNotice(id, patch) {
    const idx = notices.findIndex((n) => n.id === id);
    if (idx === -1) return ok(null, "Notice not found");
    notices[idx] = { ...notices[idx], ...patch };
    return ok(notices[idx], "Notice updated");
  },
  async deleteNotice(id) {
    const idx = notices.findIndex((n) => n.id === id);
    if (idx > -1) notices.splice(idx, 1);
    return ok(id, "Notice deleted");
  },
  async getCategoryOptions() {
    return ok([...NOTICE_CATEGORIES], "Categories loaded");
  },
};
