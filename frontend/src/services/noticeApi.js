/**
 * Notice API — school-wide and class-level announcements.
 * Mock data today; endpoints will live under `${API_BASE_URL}/notices`.
 */
import { apiPath, ok } from "./apiClient";
import { notices } from "@/utils/mockData";

const NOTICES_BASE = apiPath("/notices");

const sorted = (list) =>
  [...list].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || b.postedAt.localeCompare(a.postedAt),
  );

/** All notices, newest first (pinned on top). */
export async function all() {
  return ok(sorted(notices));
}

/** Notices visible to a class: school-wide + class-specific. */
export async function forClass(classId) {
  return ok(sorted(notices.filter((n) => n.audience === "school" || n.classId === classId)));
}

/** Post a new notice (school-wide or to a specific class). */
export async function post(notice) {
  const created = {
    id: `n${notices.length + 1}`,
    postedAt: new Date().toISOString().slice(0, 10),
    pinned: false,
    audience: "school",
    classId: null,
    ...notice,
  };
  notices.unshift(created);
  return ok(created, "Notice published");
}
