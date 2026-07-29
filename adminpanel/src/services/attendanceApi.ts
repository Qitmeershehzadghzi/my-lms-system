/** Attendance resource — scans, dashboard stats, reports and trends. */
import { ok, type ApiResponse } from "./apiClient";
import {
  attendance,
  classes,
  students,
  teachers,
  activity,
  type AttendanceRecord,
} from "@/utils/seedData";
import { percent, toISODate } from "@/utils/formatters";

export interface ScanResult {
  duplicate: boolean;
  record: AttendanceRecord | null;
  personName: string;
  className: string;
}

export interface AttendanceRow {
  id: string;
  personId: string;
  personName: string;
  personType: "student" | "teacher";
  className: string;
  date: string;
  time: string;
  status: string;
}

const today = () => toISODate(new Date());

const nameOf = (r: AttendanceRecord) =>
  (r.personType === "student"
    ? students.find((s) => s.id === r.personId)?.name
    : teachers.find((t) => t.id === r.personId)?.name) ?? "Unknown";

const classNameOf = (id: string) => classes.find((c) => c.id === id)?.name ?? "—";

const toRow = (r: AttendanceRecord): AttendanceRow => ({
  id: r.id,
  personId: r.personId,
  personName: nameOf(r),
  personType: r.personType,
  className: classNameOf(r.classId),
  date: r.date,
  time: r.time,
  status: r.status,
});

export const attendanceApi = {
  /** Aggregate numbers for the dashboard stat cards. */
  async getDashboardStats() {
    const t = today();
    const todays = attendance.filter((a) => a.date === t && a.personType === "student");
    const present = todays.filter((a) => a.status !== "absent").length;
    return ok(
      {
        totalStudents: students.length,
        totalTeachers: teachers.length,
        totalClasses: classes.length,
        todayAttendancePct: percent(present, todays.length),
        todayScans: todays.length,
        pendingApprovals: 0,
      },
      "Stats loaded",
    );
  },

  /** Attendance percentage per day for the last `days` days. */
  async getWeeklyTrend(days = 7) {
    const out: { day: string; present: number; absent: number; pct: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = toISODate(d);
      const recs = attendance.filter((a) => a.date === key && a.personType === "student");
      const present = recs.filter((a) => a.status !== "absent").length;
      out.push({
        day: d.toLocaleDateString("en-GB", { weekday: "short" }),
        present,
        absent: recs.length - present,
        pct: percent(present, recs.length),
      });
    }
    return ok(out, "Trend loaded");
  },

  /** Attendance percentage per class over the whole history. */
  async getClassComparison() {
    const data = classes.map((c) => {
      const recs = attendance.filter((a) => a.classId === c.id && a.personType === "student");
      const present = recs.filter((a) => a.status !== "absent").length;
      return { name: c.name, pct: percent(present, recs.length) };
    });
    return ok(data, "Comparison loaded");
  },

  /** Overall present/late/absent split for donut charts. */
  async getStatusBreakdown() {
    const total = attendance.length;
    const of = (s: string) => attendance.filter((a) => a.status === s).length;
    return ok(
      [
        { name: "Present", value: of("present"), pct: percent(of("present"), total) },
        { name: "Late", value: of("late"), pct: percent(of("late"), total) },
        { name: "Absent", value: of("absent"), pct: percent(of("absent"), total) },
      ],
      "Breakdown loaded",
    );
  },

  async getRecords(filters?: {
    classId?: string;
    status?: string;
    from?: string;
    to?: string;
    personId?: string;
    personType?: string;
  }): Promise<ApiResponse<AttendanceRow[]>> {
    let list = [...attendance];
    if (filters?.classId && filters.classId !== "all")
      list = list.filter((a) => a.classId === filters.classId);
    if (filters?.status && filters.status !== "all")
      list = list.filter((a) => a.status === filters.status);
    if (filters?.personType && filters.personType !== "all")
      list = list.filter((a) => a.personType === filters.personType);
    if (filters?.personId && filters.personId !== "all")
      list = list.filter((a) => a.personId === filters.personId);
    if (filters?.from) list = list.filter((a) => a.date >= filters.from!);
    if (filters?.to) list = list.filter((a) => a.date <= filters.to!);
    list.sort((a, b) => (a.time < b.time ? 1 : -1));
    return ok(list.slice(0, 400).map(toRow), "Records loaded");
  },

  /** Mark attendance from a scanned QR payload (person id). */
  async markAttendance(personId: string, personType: "student" | "teacher"): Promise<ApiResponse<ScanResult>> {
    const t = today();
    const existing = attendance.find(
      (a) => a.personId === personId && a.date === t && a.personType === personType,
    );
    const person =
      personType === "student"
        ? students.find((s) => s.id === personId)
        : teachers.find((x) => x.id === personId);
    if (!person) {
      return { success: false, data: { duplicate: false, record: null, personName: "", className: "" }, message: "Unknown QR code" };
    }
    const classId = personType === "student" ? (person as { classId: string }).classId : (person as { classIds: string[] }).classIds[0];
    if (existing) {
      return ok(
        { duplicate: true, record: existing, personName: person.name, className: classNameOf(classId) },
        `${person.name} is already marked today`,
        200,
      );
    }
    const now = new Date();
    const record: AttendanceRecord = {
      id: `a${Date.now()}`,
      personId,
      personType,
      classId,
      date: t,
      time: now.toISOString(),
      status: now.getHours() >= 9 ? "late" : "present",
    };
    attendance.push(record);
    activity.unshift({
      id: `ac${Date.now()}`,
      kind: "scan",
      message: `${person.name} marked ${record.status} in ${classNameOf(classId)}`,
      at: now.toISOString(),
    });
    return ok(
      { duplicate: false, record, personName: person.name, className: classNameOf(classId) },
      `${person.name} marked ${record.status}`,
      200,
    );
  },

  async getRecentActivity() {
    return ok(activity.slice(0, 8), "Activity loaded");
  },
};
