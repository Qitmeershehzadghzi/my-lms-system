/** Settings resource — institute profile, admin user management and academic year. */
import { apiPath, ok } from "./apiClient";
const SETTINGS_BASE = apiPath("/settings");
import { academicYears, adminUsers, nextId } from "@/utils/seedData";
import { INSTITUTE } from "@/utils/constants";
let profile = { ...INSTITUTE, logoUrl: null };
export const settingsApi = {
  async getProfile() {
    return ok(profile, "Profile loaded");
  },
  async updateProfile(patch) {
    profile = { ...profile, ...patch };
    return ok(profile, "Institute profile saved");
  },
  async getAdmins() {
    return ok([...adminUsers], "Admins loaded");
  },
  async addAdmin(payload) {
    const record = {
      ...payload,
      id: nextId("u"),
      addedAt: new Date().toISOString().slice(0, 10),
    };
    adminUsers.push(record);
    return ok(record, "Admin user added");
  },
  async removeAdmin(id) {
    const idx = adminUsers.findIndex((u) => u.id === id);
    if (idx > -1) adminUsers.splice(idx, 1);
    return ok(id, "Admin user removed");
  },
  async getAcademicYears() {
    return ok([...academicYears], "Academic years loaded");
  },
  async setCurrentYear(id) {
    const target = academicYears.find((y) => y.id === id);
    if (!target) return ok(null, "Year not found");
    academicYears.forEach((y) => (y.current = y.id === id));
    return ok(target, "Academic year updated");
  },
};
