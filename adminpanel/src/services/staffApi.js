/** Staff resource — staff records, attendance and leave approvals. */
import { apiPath, ok } from "./apiClient";
const STAFF_BASE = apiPath("/staff");
import { staff, leaveRequests, attendance, teachers, nextId } from "@/utils/seedData";
import { LEAVE_STATUS, LEAVE_TYPES } from "@/utils/constants";
import { toISODate } from "@/utils/formatters";
export const staffApi = {
  async getStaff() {
    return ok([...staff], "Staff loaded");
  },
  async getStaffAttendance(filters) {
    const ids = new Set(staff.map((s) => s.id));
    let list = attendance
      .filter((a) => ids.has(a.personId))
      .map((a) => {
        const s = staff.find((x) => x.id === a.personId);
        return {
          id: a.id,
          staffId: a.personId,
          name: s?.name ?? "Unknown",
          position: s?.position ?? "—",
          date: a.date,
          status: a.status,
        };
      });
    if (filters?.from) list = list.filter((r) => r.date >= filters.from);
    if (filters?.to) list = list.filter((r) => r.date <= filters.to);
    if (filters?.status && filters.status !== "all")
      list = list.filter((r) => r.status === filters.status);
    list.sort((a, b) => (a.date < b.date ? 1 : -1));
    return ok(list.slice(0, 300), "Staff attendance loaded");
  },
  async getLeaveRequests() {
    const all = [...leaveRequests].sort((a, b) => (a.appliedAt < b.appliedAt ? 1 : -1));
    return ok(all, "Leave requests loaded");
  },
  async setLeaveStatus(id, status) {
    const idx = leaveRequests.findIndex((l) => l.id === id);
    if (idx === -1) return ok(null, "Request not found");
    leaveRequests[idx] = { ...leaveRequests[idx], status };
    return ok(leaveRequests[idx], `Leave ${status}`);
  },
  async createLeave(payload) {
    const record = {
      ...payload,
      id: nextId("lv"),
      appliedAt: toISODate(new Date()),
      status: "pending",
    };
    leaveRequests.unshift(record);
    return ok(record, "Leave request submitted");
  },
  async getLeaveTypeOptions() {
    return ok([...LEAVE_TYPES], "Leave types loaded");
  },
  async getLeaveStatusOptions() {
    return ok([...LEAVE_STATUS], "Statuses loaded");
  },
  async getLeaveCandidates() {
    return ok(
      [
        ...teachers.map((t) => ({ id: t.id, name: t.name, type: "teacher" })),
        ...staff.map((s) => ({ id: s.id, name: s.name, type: "staff" })),
      ],
      "Candidates loaded",
    );
  },
};
