/** Settings resource — institute profile + admin user management. */
import { ok, type ApiResponse } from "./apiClient";
import { adminUsers, nextId, type AdminUser } from "@/utils/seedData";
import { INSTITUTE } from "@/utils/constants";

export interface InstituteProfile {
  name: string;
  tagline: string;
  address: string;
  email: string;
  phone: string;
  logoUrl: string | null;
}

let profile: InstituteProfile = { ...INSTITUTE, logoUrl: null };

export const settingsApi = {
  async getProfile(): Promise<ApiResponse<InstituteProfile>> {
    return ok(profile, "Profile loaded");
  },
  async updateProfile(patch: Partial<InstituteProfile>): Promise<ApiResponse<InstituteProfile>> {
    profile = { ...profile, ...patch };
    return ok(profile, "Institute profile saved");
  },
  async getAdmins(): Promise<ApiResponse<AdminUser[]>> {
    return ok([...adminUsers], "Admins loaded");
  },
  async addAdmin(payload: Omit<AdminUser, "id" | "addedAt">): Promise<ApiResponse<AdminUser>> {
    const record: AdminUser = { ...payload, id: nextId("u"), addedAt: new Date().toISOString().slice(0, 10) };
    adminUsers.push(record);
    return ok(record, "Admin user added");
  },
  async removeAdmin(id: string): Promise<ApiResponse<string>> {
    const idx = adminUsers.findIndex((u) => u.id === id);
    if (idx > -1) adminUsers.splice(idx, 1);
    return ok(id, "Admin user removed");
  },
};
