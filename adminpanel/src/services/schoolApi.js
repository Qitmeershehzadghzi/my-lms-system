/** School resource — multi-branch schools (super admin) + academic years. */
import { apiPath, ok } from "./apiClient";
const SCHOOLS_BASE = apiPath("/schools");
import { academicYears, nextId } from "@/utils/seedData";
export const schools = [
  {
    id: "sc1",
    name: "Main Campus",
    city: "Springfield",
    students: 320,
    teachers: 18,
    status: "active",
    joinedAt: "2024-09-01",
  },
  {
    id: "sc2",
    name: "North Branch",
    city: "Riverside",
    students: 145,
    teachers: 9,
    status: "active",
    joinedAt: "2025-01-10",
  },
  {
    id: "sc3",
    name: "West Campus",
    city: "Lakeview",
    students: 98,
    teachers: 6,
    status: "active",
    joinedAt: "2025-09-01",
  },
];
export const schoolApi = {
  async getSchools() {
    return ok([...schools], "Schools loaded");
  },
  async createSchool(payload) {
    const record = {
      ...payload,
      id: nextId("sc"),
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    schools.push(record);
    return ok(record, "School added");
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
