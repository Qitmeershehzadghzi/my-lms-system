/**
 * Deterministic mock data seed for the whole admin panel.
 * A fixed-seed PRNG keeps SSR and client renders identical.
 * This file is the ONLY place dummy records are created — services read from it.
 */
import { FEE_TERMS, SUBJECTS, WEEK_DAYS } from "./constants";
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260712);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const int = (min, max) => min + Math.floor(rand() * (max - min + 1));
const FIRST = [
  "Ava",
  "Liam",
  "Sophia",
  "Noah",
  "Mia",
  "Ethan",
  "Isabella",
  "Lucas",
  "Amelia",
  "Mason",
  "Harper",
  "Elijah",
  "Evelyn",
  "James",
  "Abigail",
  "Benjamin",
  "Emily",
  "Alexander",
  "Elizabeth",
  "Daniel",
  "Chloe",
  "Michael",
  "Grace",
  "Henry",
  "Lily",
  "Samuel",
  "Zoe",
  "David",
  "Aria",
  "Joseph",
  "Nora",
  "Matthew",
  "Lucy",
  "Andrew",
  "Ruby",
  "Jack",
  "Hannah",
  "Leo",
  "Stella",
  "Owen",
  "Eleanor",
  "Caleb",
  "Alice",
  "Ryan",
  "Violet",
  "Nathan",
  "Clara",
  "Isaac",
  "Penelope",
  "Adam",
];
const LAST = [
  "Thompson",
  "Patel",
  "Garcia",
  "Kim",
  "Johnson",
  "Chen",
  "Martinez",
  "Brown",
  "Davis",
  "Wilson",
  "Anderson",
  "Thomas",
  "Taylor",
  "Moore",
  "Jackson",
  "Martin",
  "Lee",
  "Perez",
  "White",
  "Harris",
  "Clark",
  "Lewis",
  "Walker",
  "Hall",
  "Young",
  "King",
  "Wright",
  "Lopez",
  "Hill",
  "Scott",
  "Green",
  "Adams",
  "Baker",
  "Nelson",
  "Carter",
  "Mitchell",
  "Roberts",
  "Turner",
  "Phillips",
  "Campbell",
];
const name = () => `${pick(FIRST)} ${pick(LAST)}`;
const OCCUPATIONS = [
  "Engineer",
  "Teacher",
  "Business Owner",
  "Physician",
  "Accountant",
  "Designer",
  "Consultant",
  "Nurse",
  "Software Developer",
  "Retail Manager",
];
const daysAgo = (n) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
};
const iso = (d) => d.toISOString().slice(0, 10);
export const classes = [
  {
    id: "c1",
    name: "Grade 6",
    level: "Middle School",
    room: "Room 101",
    teacherIds: [],
    createdAt: iso(daysAgo(420)),
  },
  {
    id: "c2",
    name: "Grade 7",
    level: "Middle School",
    room: "Room 102",
    teacherIds: [],
    createdAt: iso(daysAgo(410)),
  },
  {
    id: "c3",
    name: "Grade 8",
    level: "Middle School",
    room: "Room 103",
    teacherIds: [],
    createdAt: iso(daysAgo(400)),
  },
  {
    id: "c4",
    name: "Grade 9",
    level: "High School",
    room: "Lab A",
    teacherIds: [],
    createdAt: iso(daysAgo(390)),
  },
  {
    id: "c5",
    name: "Grade 10",
    level: "High School",
    room: "Lab B",
    teacherIds: [],
    createdAt: iso(daysAgo(380)),
  },
  {
    id: "c6",
    name: "Grade 11",
    level: "High School",
    room: "Room 201",
    teacherIds: [],
    createdAt: iso(daysAgo(370)),
  },
];
export const teachers = Array.from({ length: 8 }, (_, i) => {
  const assigned = [];
  for (let c = 0; c < 6; c++) {
    if ((i + c) % 3 === 0) assigned.push(classes[c].id);
  }
  if (assigned.length === 0) assigned.push(classes[i % classes.length].id);
  return {
    id: `t${i + 1}`,
    name: `${pick(["Ms.", "Mr.", "Dr."])} ${name()}`,
    employeeNo: `EMP-${1001 + i}`,
    subject: SUBJECTS[i % SUBJECTS.length],
    classIds: assigned,
    phone: `+1 (555) ${int(100, 999)}-${int(1000, 9999)}`,
    email: `teacher${i + 1}@school.edu`,
    status: i === 7 ? "inactive" : "active",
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
export const parents = Array.from({ length: 40 }, (_, i) => ({
  id: `p${i + 1}`,
  name: name(),
  email: `parent${i + 1}@parent.school.edu`,
  phone: `+1 (555) ${int(100, 999)}-${int(1000, 9999)}`,
  occupation: pick(OCCUPATIONS),
  childIds: [],
  status: "active",
}));
export const students = Array.from({ length: 50 }, (_, i) => {
  const cls = classes[i % classes.length];
  // Students 0–29 map 1:1 to parents p1–p30; students 30–49 map two-per-parent to p31–p40.
  const parentIdx = i < 30 ? i : 30 + Math.floor((i - 30) / 2);
  const parent = parents[parentIdx];
  parent.childIds.push(`s${i + 1}`);
  return {
    id: `s${i + 1}`,
    rollNo: `STU-${String(i + 1).padStart(3, "0")}`,
    name: name(),
    guardian: parent.name,
    parentId: parent.id,
    classId: cls.id,
    phone: `+1 (555) ${int(100, 999)}-${int(1000, 9999)}`,
    email: `student${i + 1}@student.school.edu`,
    status: rand() > 0.9 ? "inactive" : "active",
    joinedAt: iso(daysAgo(int(30, 500))),
    photo: null,
  };
});
export const timetable = [];
let tid = 1;
classes.forEach((c, ci) => {
  WEEK_DAYS.forEach((day) => {
    for (let period = 1; period <= 5; period++) {
      const teacher = teachers[(ci + day.length + period) % teachers.length];
      timetable.push({
        id: `tt${tid++}`,
        classId: c.id,
        day,
        period,
        subject: teacher.subject,
        teacherId: teacher.id,
      });
    }
  });
});
export const staff = [
  {
    id: "st1",
    name: "Evelyn Brooks",
    position: "Office Manager",
    department: "Administration",
    phone: "+1 (555) 210-4412",
    email: "evelyn.brooks@school.edu",
    status: "active",
    joinedAt: iso(daysAgo(800)),
  },
  {
    id: "st2",
    name: "Nathan Cole",
    position: "Accountant",
    department: "Finance",
    phone: "+1 (555) 210-4403",
    email: "nathan.cole@school.edu",
    status: "active",
    joinedAt: iso(daysAgo(720)),
  },
  {
    id: "st3",
    name: "Clara Nguyen",
    position: "Librarian",
    department: "Library",
    phone: "+1 (555) 210-4417",
    email: "clara.nguyen@school.edu",
    status: "active",
    joinedAt: iso(daysAgo(610)),
  },
  {
    id: "st4",
    name: "Marcus Reed",
    position: "IT Technician",
    department: "Technology",
    phone: "+1 (555) 210-4420",
    email: "marcus.reed@school.edu",
    status: "active",
    joinedAt: iso(daysAgo(300)),
  },
  {
    id: "st5",
    name: "Priya Shah",
    position: "Counselor",
    department: "Student Services",
    phone: "+1 (555) 210-4431",
    email: "priya.shah@school.edu",
    status: "active",
    joinedAt: iso(daysAgo(540)),
  },
  {
    id: "st6",
    name: "Owen Foster",
    position: "Security Officer",
    department: "Operations",
    phone: "+1 (555) 210-4435",
    email: "owen.foster@school.edu",
    status: "inactive",
    joinedAt: iso(daysAgo(260)),
  },
];
export const attendance = [];
let aid = 1;
for (let d = 29; d >= 0; d--) {
  const day = daysAgo(d);
  if (day.getDay() === 0 || day.getDay() === 6) continue; // weekends
  const dateStr = iso(day);
  for (const s of students) {
    if (s.status === "inactive") continue;
    const roll = rand();
    const status = roll > 0.14 ? "present" : roll > 0.06 ? "late" : "absent";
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
  for (const st of staff) {
    if (st.status === "inactive") continue;
    const at = new Date(day);
    at.setHours(8, int(30, 59));
    attendance.push({
      id: `a${aid++}`,
      personId: st.id,
      personType: "staff",
      classId: "c0",
      date: dateStr,
      time: at.toISOString(),
      status: rand() > 0.12 ? "present" : "absent",
    });
  }
}
export const leaveRequests = [
  {
    id: "lv1",
    personId: "t2",
    personName: teachers[1].name,
    personType: "teacher",
    type: "sick",
    from: iso(daysAgo(2)),
    to: iso(daysAgo(1)),
    days: 2,
    reason: "Flu and fever, advised rest by doctor.",
    status: "pending",
    appliedAt: iso(daysAgo(4)),
  },
  {
    id: "lv2",
    personId: "t4",
    personName: teachers[3].name,
    personType: "teacher",
    type: "casual",
    from: iso(daysAgo(-3)),
    to: iso(daysAgo(-1)),
    days: 3,
    reason: "Family function out of town.",
    status: "approved",
    appliedAt: iso(daysAgo(-8)),
  },
  {
    id: "lv3",
    personId: "st1",
    personName: staff[0].name,
    personType: "staff",
    type: "annual",
    from: iso(daysAgo(-10)),
    to: iso(daysAgo(-4)),
    days: 7,
    reason: "Annual vacation.",
    status: "approved",
    appliedAt: iso(daysAgo(-15)),
  },
  {
    id: "lv4",
    personId: "t6",
    personName: teachers[5].name,
    personType: "teacher",
    type: "casual",
    from: iso(daysAgo(5)),
    to: iso(daysAgo(5)),
    days: 1,
    reason: "Personal errand.",
    status: "pending",
    appliedAt: iso(daysAgo(1)),
  },
  {
    id: "lv5",
    personId: "st3",
    personName: staff[2].name,
    personType: "staff",
    type: "sick",
    from: iso(daysAgo(1)),
    to: iso(daysAgo(1)),
    days: 1,
    reason: "Migraine.",
    status: "pending",
    appliedAt: iso(daysAgo(1)),
  },
  {
    id: "lv6",
    personId: "t1",
    personName: teachers[0].name,
    personType: "teacher",
    type: "annual",
    from: iso(daysAgo(-20)),
    to: iso(daysAgo(-13)),
    days: 8,
    reason: "Extended family trip.",
    status: "rejected",
    appliedAt: iso(daysAgo(-25)),
  },
  {
    id: "lv7",
    personId: "t7",
    personName: teachers[6].name,
    personType: "teacher",
    type: "casual",
    from: iso(daysAgo(2)),
    to: iso(daysAgo(3)),
    days: 2,
    reason: "Medical appointment.",
    status: "approved",
    appliedAt: iso(daysAgo(3)),
  },
  {
    id: "lv8",
    personId: "st4",
    personName: staff[3].name,
    personType: "staff",
    type: "casual",
    from: iso(daysAgo(7)),
    to: iso(daysAgo(7)),
    days: 1,
    reason: "Home maintenance.",
    status: "pending",
    appliedAt: iso(daysAgo(2)),
  },
];
const CONTENT_TITLES = [
  "Algebra Fundamentals — Chapter 3",
  "Physics Lab Manual",
  "Chemistry Past Paper 2025",
  "English Essay Writing Guide",
  "World History Timeline Handout",
  "Biology Diagrams Workbook",
  "Computer Science Basics",
  "Poetry Anthology — Grade 9",
  "Geometry Theorems Notes",
  "Periodic Table Study Sheet",
  "Creative Writing Prompts",
  "Geography Map Skills",
  "Grammar Practice Booklet",
  "Physics Formula Sheet",
  "Literature Revision Notes",
];
export const contentFiles = CONTENT_TITLES.map((title, i) => ({
  id: `f${i + 1}`,
  title,
  type: ["notes", "paper", "book"][i % 3],
  classId: classes[i % classes.length].id,
  uploadedBy: teachers[i % teachers.length].name,
  sizeKb: int(120, 8400),
  uploadedAt: daysAgo(int(0, 25)).toISOString(),
  approval: ["approved", "approved", "pending", "rejected"][i % 4],
}));
export const exams = [
  { id: "e1", name: "Term 1 Midterm", term: "Term 1", date: iso(daysAgo(75)), published: true },
  { id: "e2", name: "Term 1 Final", term: "Term 1", date: iso(daysAgo(30)), published: true },
  { id: "e3", name: "Term 2 Midterm", term: "Term 2", date: iso(daysAgo(5)), published: false },
];
export const examResults = [];
let rid = 1;
exams.forEach((exam) => {
  students.forEach((s) => {
    const classSubjects = timetable
      .filter((tt) => tt.classId === s.classId)
      .map((tt) => tt.subject)
      .filter((v, i, a) => a.indexOf(v) === i);
    classSubjects.slice(0, 5).forEach((subject) => {
      examResults.push({
        id: `r${rid++}`,
        examId: exam.id,
        studentId: s.id,
        subject,
        maxMarks: 100,
        marks: int(52, 99),
      });
    });
  });
});
export const feeStructure = classes.flatMap((c, ci) =>
  FEE_TERMS.map((term) => ({
    id: `fs${c.id}-${term === "Term 1" ? 1 : 2}`,
    classId: c.id,
    term,
    amount: 4200 + ci * 350,
  })),
);
export const feeRecords = [];
let fid = 1;
students.forEach((s, si) => {
  FEE_TERMS.forEach((term, ti) => {
    const structure = feeStructure.find((fs) => fs.classId === s.classId && fs.term === term);
    const roll = rand();
    const overdue = ti === 0; // Term 1 already due, Term 2 upcoming
    let paid;
    if (overdue)
      paid = roll > 0.22 ? structure.amount : roll > 0.08 ? Math.round(structure.amount * 0.5) : 0;
    else
      paid = roll > 0.7 ? structure.amount : roll > 0.35 ? Math.round(structure.amount * 0.6) : 0;
    const status = paid >= structure.amount ? "paid" : paid > 0 ? "partial" : "due";
    const payments = [];
    if (paid > 0) {
      const first = Math.min(paid, Math.round(structure.amount * 0.5));
      payments.push({
        id: `pay${fid}a`,
        amount: first,
        date: iso(daysAgo(int(5, 60))),
        method: ["cash", "card", "bank"][int(0, 2)],
        reference: `CHL-${int(1000, 9999)}`,
      });
      if (paid > first) {
        payments.push({
          id: `pay${fid}b`,
          amount: paid - first,
          date: iso(daysAgo(int(1, 20))),
          method: ["cash", "card", "bank"][int(0, 2)],
          reference: `CHL-${int(1000, 9999)}`,
        });
      }
    }
    feeRecords.push({
      id: `fee${fid++}`,
      studentId: s.id,
      term,
      total: structure.amount,
      paid,
      dueDate: iso(daysAgo(overdue ? 15 - (si % 30) : -(45 - (si % 30)))),
      status,
      payments,
    });
  });
});
const NOTICE_BODIES = [
  "The midterm exam timetable has been published. Please review your subject schedule and arrive ten minutes early on exam days.",
  "Parents are invited to attend the annual open house this Saturday. Classroom exhibitions start at 10:00 AM in the main hall.",
  "School will remain closed on Monday due to the public holiday. Classes resume as usual on Tuesday.",
  "Science fair entries are now open for grades 8–11. Registration closes at the end of the month.",
  "Reminder: term fees are due by the end of this month. Late payments will incur a small surcharge.",
  "The winter sports week begins next Monday. Students should bring their sports kits on scheduled days.",
  "A parent-teacher conference will be held for your grade this week. Please book a slot online.",
  "Library book fair is happening all week during recess. Special discounts for students.",
  "Please note the updated bus route schedule posted at the front office and on the portal.",
  "Congratulations to the debate team for winning the regional championship this weekend!",
];
export const notices = NOTICE_BODIES.map((body, i) => ({
  id: `n${i + 1}`,
  title: [
    "Midterm Exam Timetable Published",
    "Annual Open House Invitation",
    "Holiday Notice — School Closed Monday",
    "Science Fair Registrations Open",
    "Fee Payment Reminder",
    "Winter Sports Week",
    "Parent-Teacher Conference",
    "Library Book Fair",
    "Updated Bus Route Schedule",
    "Debate Team Wins Regional Title",
  ][i],
  body,
  category: [
    "exam",
    "event",
    "general",
    "event",
    "fee",
    "event",
    "general",
    "event",
    "general",
    "event",
  ][i],
  audience: i === 3 || i === 6 ? classes[i % classes.length].id : "all",
  author: i % 2 === 0 ? "School Office" : "Principal's Office",
  createdAt: daysAgo(int(0, 20)).toISOString(),
  pinned: i === 0 || i === 4,
}));
export const activity = [
  {
    id: "ac1",
    kind: "scan",
    message: `${students[3].name} marked present in ${classes[3].name}`,
    at: new Date(Date.now() - 6e5).toISOString(),
  },
  {
    id: "ac2",
    kind: "upload",
    message: `${teachers[1].name} uploaded "Chemistry Past Paper 2025"`,
    at: new Date(Date.now() - 26e5).toISOString(),
  },
  {
    id: "ac3",
    kind: "fee",
    message: `Fee payment of $1,250 received from ${students[5].name}`,
    at: new Date(Date.now() - 47e5).toISOString(),
  },
  {
    id: "ac4",
    kind: "scan",
    message: `${teachers[0].name} checked in at 07:42`,
    at: new Date(Date.now() - 52e5).toISOString(),
  },
  {
    id: "ac5",
    kind: "enrollment",
    message: `${students[11].name} enrolled in ${classes[1].name}`,
    at: new Date(Date.now() - 86e5).toISOString(),
  },
  {
    id: "ac6",
    kind: "system",
    message: "Daily attendance report generated",
    at: new Date(Date.now() - 172e5).toISOString(),
  },
  {
    id: "ac7",
    kind: "upload",
    message: "Content pending approval: Geometry Theorems Notes",
    at: new Date(Date.now() - 260e5).toISOString(),
  },
  {
    id: "ac8",
    kind: "system",
    message: `Leave request approved for ${teachers[3].name}`,
    at: new Date(Date.now() - 380e5).toISOString(),
  },
];
export const adminUsers = [
  {
    id: "u1",
    name: "Daniel Wright",
    email: "superadmin@school.edu",
    role: "Super Admin",
    addedAt: iso(daysAgo(500)),
  },
  {
    id: "u2",
    name: "Priya Sharma",
    email: "admin@school.edu",
    role: "Admin",
    addedAt: iso(daysAgo(220)),
  },
  {
    id: "u3",
    name: "Marcus Lee",
    email: "principal@school.edu",
    role: "Principal",
    addedAt: iso(daysAgo(60)),
  },
];
export const academicYears = [
  { id: "ay1", name: "2024–2025", startDate: "2024-09-01", endDate: "2025-06-30", current: false },
  { id: "ay2", name: "2025–2026", startDate: "2025-09-01", endDate: "2026-06-30", current: true },
];
export const nextId = (prefix) => `${prefix}${Math.floor(Math.random() * 1e6)}`;
