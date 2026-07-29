/**
 * Deterministic mock data seed for the whole admin panel.
 * A fixed-seed PRNG keeps SSR and client renders identical.
 * This file is the ONLY place dummy records are created — services read from it.
 */
import {
  SUBJECTS,
  type AttendanceStatus,
  type ApprovalStatus,
  type ContentType,
  type PersonStatus,
} from "./constants";

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20240712);
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

export interface ClassRecord {
  id: string;
  name: string;
  level: string;
  room: string;
  teacherIds: string[];
  createdAt: string;
}

export interface Student {
  id: string;
  rollNo: string;
  name: string;
  guardian: string;
  classId: string;
  phone: string;
  email: string;
  status: PersonStatus;
  joinedAt: string;
  photo: string | null;
}

export interface Teacher {
  id: string;
  name: string;
  employeeNo: string;
  subject: string;
  classIds: string[];
  phone: string;
  email: string;
  status: PersonStatus;
  joinedAt: string;
  photo: string | null;
}

export interface AttendanceRecord {
  id: string;
  personId: string;
  personType: "student" | "teacher";
  classId: string;
  date: string; // yyyy-mm-dd
  time: string; // ISO datetime
  status: AttendanceStatus;
}

export interface ContentFile {
  id: string;
  title: string;
  type: ContentType;
  classId: string;
  uploadedBy: string;
  sizeKb: number;
  uploadedAt: string;
  approval: ApprovalStatus;
}

export interface ActivityEntry {
  id: string;
  kind: "scan" | "upload" | "enrollment" | "system";
  message: string;
  at: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "Super Admin" | "Admin" | "Viewer";
  addedAt: string;
}

const FIRST = [
  "Muhammad", "Ahmed", "Bilal", "Hamza", "Usman", "Abdullah", "Zaid", "Faizan", "Talha",
  "Ibrahim", "Yusuf", "Anas", "Saad", "Umair", "Rehan", "Owais", "Danish", "Kashif",
  "Noman", "Imran",
];
const LAST = [
  "Attari", "Qadri", "Raza", "Siddiqui", "Farooqi", "Ansari", "Sheikh", "Hashmi",
  "Chishti", "Naqshbandi",
];
const name = () => `${pick(FIRST)} ${pick(LAST)}`;

const daysAgo = (n: number) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
};
const iso = (d: Date) => d.toISOString().slice(0, 10);

/* ---------------- Classes ---------------- */
export const classes: ClassRecord[] = [
  { id: "c1", name: "Darjah Awwal", level: "Year 1", room: "Hall A", teacherIds: [], createdAt: iso(daysAgo(400)) },
  { id: "c2", name: "Darjah Doum", level: "Year 2", room: "Hall B", teacherIds: [], createdAt: iso(daysAgo(390)) },
  { id: "c3", name: "Darjah Soum", level: "Year 3", room: "Hall C", teacherIds: [], createdAt: iso(daysAgo(370)) },
  { id: "c4", name: "Hifz Section", level: "Hifz", room: "Masjid Hall", teacherIds: [], createdAt: iso(daysAgo(300)) },
  { id: "c5", name: "Tajweed Special", level: "Foundation", room: "Room 12", teacherIds: [], createdAt: iso(daysAgo(180)) },
];

/* ---------------- Teachers ---------------- */
export const teachers: Teacher[] = Array.from({ length: 6 }, (_, i) => {
  const assigned = classes.filter(() => rand() > 0.6).map((c) => c.id);
  if (assigned.length === 0) assigned.push(classes[i % classes.length].id);
  return {
    id: `t${i + 1}`,
    name: `Maulana ${name()}`,
    employeeNo: `EMP-${1001 + i}`,
    subject: SUBJECTS[i % SUBJECTS.length],
    classIds: assigned,
    phone: `+92 3${int(10, 49)} ${int(1000000, 9999999)}`,
    email: `teacher${i + 1}@jamiatulmadinah.edu`,
    status: i === 5 ? "inactive" : "active",
    joinedAt: iso(daysAgo(int(200, 900))),
    photo: null,
  };
});
teachers.forEach((t) =>
  t.classIds.forEach((cid) => {
    const c = classes.find((x) => x.id === cid);
    if (c && !c.teacherIds.includes(t.id)) c.teacherIds.push(t.id);
  }),
);

/* ---------------- Students ---------------- */
export const students: Student[] = Array.from({ length: 40 }, (_, i) => {
  const cls = classes[i % classes.length];
  return {
    id: `s${i + 1}`,
    rollNo: `JTM-${String(i + 1).padStart(3, "0")}`,
    name: name(),
    guardian: name(),
    classId: cls.id,
    phone: `+92 3${int(10, 49)} ${int(1000000, 9999999)}`,
    email: `student${i + 1}@jamiatulmadinah.edu`,
    status: rand() > 0.88 ? "inactive" : "active",
    joinedAt: iso(daysAgo(int(30, 500))),
    photo: null,
  };
});

/* ---------------- Attendance (30 days) ---------------- */
export const attendance: AttendanceRecord[] = [];
let aid = 1;
for (let d = 29; d >= 0; d--) {
  const day = daysAgo(d);
  if (day.getDay() === 5) continue; // Jumu'ah holiday
  const dateStr = iso(day);
  for (const s of students) {
    if (s.status === "inactive") continue;
    const roll = rand();
    const status: AttendanceStatus = roll > 0.14 ? "present" : roll > 0.06 ? "late" : "absent";
    const t = new Date(day);
    t.setHours(8, int(0, 45));
    attendance.push({
      id: `a${aid++}`,
      personId: s.id,
      personType: "student",
      classId: s.classId,
      date: dateStr,
      time: t.toISOString(),
      status,
    });
  }
  for (const t of teachers) {
    if (t.status === "inactive") continue;
    const at = new Date(day);
    at.setHours(7, int(30, 59));
    attendance.push({
      id: `a${aid++}`,
      personId: t.id,
      personType: "teacher",
      classId: t.classIds[0],
      date: dateStr,
      time: at.toISOString(),
      status: rand() > 0.1 ? "present" : "absent",
    });
  }
}

/* ---------------- Content library ---------------- */
const CONTENT_TITLES = [
  "Tajweed Rules — Chapter 1", "Hadith Compilation Notes", "Fiqh Past Paper 2024",
  "Arabic Grammar Workbook", "Seerah Timeline Handout", "Quran Memorization Plan",
  "Islamic History Summary", "Nahw Basics", "Sarf Exercises", "Weekly Test Paper — Hifz",
  "Adab & Akhlaq Guide", "Recitation Audio — Surah Yaseen", "Monthly Assessment Paper",
  "Aqaid Notes", "Dua Collection Booklet",
];
export const contentFiles: ContentFile[] = CONTENT_TITLES.map((title, i) => ({
  id: `f${i + 1}`,
  title,
  type: (["notes", "paper", "book", "audio"] as ContentType[])[i % 4],
  classId: classes[i % classes.length].id,
  uploadedBy: teachers[i % teachers.length].name,
  sizeKb: int(120, 8400),
  uploadedAt: daysAgo(int(0, 25)).toISOString(),
  approval: (["approved", "approved", "pending", "rejected"] as ApprovalStatus[])[i % 4],
}));

/* ---------------- Activity feed ---------------- */
export const activity: ActivityEntry[] = [
  { id: "ac1", kind: "scan", message: `${students[3].name} marked present in ${classes[3].name}`, at: new Date(Date.now() - 6e5).toISOString() },
  { id: "ac2", kind: "upload", message: `${teachers[1].name} uploaded "Fiqh Past Paper 2024"`, at: new Date(Date.now() - 26e5).toISOString() },
  { id: "ac3", kind: "scan", message: `${teachers[0].name} checked in at 07:42`, at: new Date(Date.now() - 52e5).toISOString() },
  { id: "ac4", kind: "enrollment", message: `${students[11].name} enrolled in ${classes[1].name}`, at: new Date(Date.now() - 86e5).toISOString() },
  { id: "ac5", kind: "system", message: "Daily attendance report generated", at: new Date(Date.now() - 172e5).toISOString() },
  { id: "ac6", kind: "upload", message: "Content pending approval: Aqaid Notes", at: new Date(Date.now() - 260e5).toISOString() },
];

/* ---------------- Admin users & institute profile ---------------- */
export const adminUsers: AdminUser[] = [
  { id: "u1", name: "Muhammad Faizan Attari", email: "admin@jamiatulmadinah.edu", role: "Super Admin", addedAt: iso(daysAgo(500)) },
  { id: "u2", name: "Abdul Rehman Qadri", email: "rehman@jamiatulmadinah.edu", role: "Admin", addedAt: iso(daysAgo(220)) },
  { id: "u3", name: "Hafiz Bilal Raza", email: "bilal@jamiatulmadinah.edu", role: "Viewer", addedAt: iso(daysAgo(60)) },
];

export const nextId = (prefix: string) => `${prefix}${Math.floor(Math.random() * 1e6)}`;
