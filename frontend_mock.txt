/**
 * Seed data for the school portal — all values are static/mock and mirror the
 * shapes we'd expect from a real API. Swap this module for real endpoints by
 * editing the services in /src/services (one file per resource).
 *
 * Scale: 6 classes · 8 teachers · 50 students · 40 parents · ~30 days of
 * attendance · 10 homework items · 3 exams with results · fees per student ·
 * 10 notices · lesson plans · parent↔teacher messages.
 */

// Deterministic pseudo-random helper so the mock data is stable across reloads.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20260801);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const dateOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
const iso = (d) => d.toISOString().slice(0, 10);

// ---------------------------------------------------------------- Classes ----
const CLASS_DEFS = [
  { id: "c1", name: "Grade 9 – Alpha", section: "9A", room: "Room 201", teacherId: "t1" },
  { id: "c2", name: "Grade 9 – Beta", section: "9B", room: "Room 202", teacherId: "t2" },
  { id: "c3", name: "Grade 10 – Alpha", section: "10A", room: "Room 301", teacherId: "t3" },
  { id: "c4", name: "Grade 10 – Beta", section: "10B", room: "Room 302", teacherId: "t4" },
  { id: "c5", name: "Grade 11 – Science", section: "11S", room: "Room 401", teacherId: "t5" },
  { id: "c6", name: "Grade 12 – Science", section: "12S", room: "Room 402", teacherId: "t6" },
];
export const classes = CLASS_DEFS.map((c) => ({ ...c, studentIds: [] }));

// --------------------------------------------------------------- Teachers ----
const TEACHER_DEFS = [
  { id: "t1", name: "Sarah Mitchell", subject: "Mathematics" },
  { id: "t2", name: "James Okafor", subject: "Physics" },
  { id: "t3", name: "Priya Sharma", subject: "Chemistry" },
  { id: "t4", name: "Daniel Brooks", subject: "English" },
  { id: "t5", name: "Elena Rodriguez", subject: "Biology" },
  { id: "t6", name: "Ahmed Hassan", subject: "History" },
  { id: "t7", name: "Grace Chen", subject: "Computer Science" },
  { id: "t8", name: "Michael Turner", subject: "Physical Education" },
];
export const teachers = TEACHER_DEFS.map((t, i) => ({
  ...t,
  role: "teacher",
  email: `${t.name.toLowerCase().replace(/\s+/g, ".")}@school.edu`,
  phone: `+1 (555) 01${(i + 1).toString().padStart(2, "0")}-${(2000 + i * 113).toString().slice(0, 4)}`,
  employeeId: `TCH-${1001 + i}`,
  joinedAt: [
    "2018-08-01",
    "2019-08-01",
    "2020-08-01",
    "2017-08-01",
    "2021-08-01",
    "2019-01-15",
    "2022-08-01",
    "2016-08-01",
  ][i],
  classIds: [],
}));

// --------------------------------------------------------------- Students ----
const STUDENT_NAMES = [
  "Ava Thompson",
  "Liam Carter",
  "Mia Anderson",
  "Noah Patel",
  "Emma Nguyen",
  "Lucas Rivera",
  "Olivia Bennett",
  "Ethan Kim",
  "Sophia Ali",
  "Mason Wright",
  "Isabella Diaz",
  "Logan Foster",
  "Amelia Morris",
  "Elijah Cooper",
  "Harper Reed",
  "Oliver Bailey",
  "Charlotte Price",
  "Benjamin Stone",
  "Aria Morgan",
  "Henry Turner",
  "Lily Adams",
  "Sebastian Hayes",
  "Zoe Campbell",
  "Jack Mitchell",
  "Nora Collins",
  "Wyatt Parker",
  "Layla Griffin",
  "Caleb Sanders",
  "Grace Evans",
  "Owen Russell",
  "Chloe Fisher",
  "Leo Coleman",
  "Stella Barnes",
  "Ryan Peters",
  "Aurora Bell",
  "Nathan Ross",
  "Hannah James",
  "Dylan Hughes",
  "Leah Brooks",
  "Carter Ward",
  "Maya Long",
  "Julian Hayes",
  "Sofia Grant",
  "Adrian Wells",
  "Ruby Sutton",
  "Blake Kimball",
  "Ivy Foster",
  "Hunter Dixon",
  "Violet Nash",
  "Gabriel Holt",
];

export const students = STUDENT_NAMES.map((name, i) => ({
  id: `s${i + 1}`,
  name,
  role: "student",
  email: `${name.toLowerCase().replace(/\s+/g, ".")}@student.school.edu`,
  phone: `+1 (555) 02${(i + 1).toString().padStart(2, "0")}-${(4000 + i * 97).toString().slice(0, 4)}`,
  classId: classes[i % classes.length].id,
  rollNo: `STU-${String(i + 1).padStart(3, "0")}`,
  dob: `20${10 + (i % 4)}-0${1 + (i % 9)}-1${i % 9}`,
  joinedAt: "2024-04-01",
}));

// Link students into classes.
classes.forEach((c) => {
  c.studentIds = students.filter((s) => s.classId === c.id).map((s) => s.id);
});

// ---------------------------------------------------------------- Parents ----
const PARENT_NAMES = [
  "Robert Thompson",
  "Maria Carter",
  "David Anderson",
  "Sanjay Patel",
  "Linh Nguyen",
  "Carlos Rivera",
  "James Bennett",
  "Jisoo Kim",
  "Fatima Ali",
  "Brian Wright",
  "Sofia Diaz",
  "Chris Foster",
  "Diana Morris",
  "Omar Cooper",
  "Hannah Reed",
  "Peter Bailey",
  "Anna Price",
  "John Stone",
  "Reza Morgan",
  "Susan Turner",
  "Tom Adams",
  "Nadia Hayes",
  "Paul Campbell",
  "Laura Mitchell",
  "Sam Collins",
  "Victor Parker",
  "Aisha Griffin",
  "Kevin Sanders",
  "Rachel Evans",
  "George Russell",
  "Monica Fisher",
  "Alex Coleman",
  "Ruth Barnes",
  "Daniel Peters",
  "Mina Bell",
  "Frank Ross",
  "Julia James",
  "Eric Hughes",
  "Nancy Brooks",
  "Henry Ward",
];

/** Parents: 30 with one child, 10 with two children (covers all 50 students). */
export const parents = (() => {
  const list = PARENT_NAMES.map((name, i) => ({
    id: `p${i + 1}`,
    name,
    role: "parent",
    email: `${name.toLowerCase().replace(/\s+/g, ".")}@parent.school.edu`,
    phone: `+1 (555) 03${(i + 1).toString().padStart(2, "0")}-${(7000 + i * 131).toString().slice(0, 4)}`,
    occupation: pick([
      "Engineer",
      "Teacher",
      "Business Owner",
      "Doctor",
      "Accountant",
      "Software Developer",
      "Nurse",
      "Entrepreneur",
    ]),
    childIds: [],
    joinedAt: "2024-04-01",
  }));
  // Assign one child to each of the first 30 parents, then pair the rest so
  // every parent (p1..p40) ends up with at least one child.
  students.forEach((s, i) => {
    const parentId = i < 30 ? `p${i + 1}` : `p${31 + Math.floor((i - 30) / 2)}`;
    s.parentId = parentId;
  });
  students.forEach((s) => {
    const parent = list.find((p) => p.id === s.parentId);
    if (parent) parent.childIds.push(s.id);
  });
  return list;
})();

// --------------------------------------------------------------- Timetable ----
const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const PERIODS = [
  { start: "08:00", end: "08:45" },
  { start: "08:45", end: "09:30" },
  { start: "09:45", end: "10:30" },
  { start: "10:30", end: "11:15" },
  { start: "11:30", end: "12:15" },
  { start: "12:15", end: "13:00" },
  { start: "14:00", end: "14:45" },
];

/**
 * Builds a weekly timetable per class: each class covers every subject, rotated
 * across days so each day holds 7 of the 8 subjects.
 */
export const timetable = (() => {
  const rows = [];
  let n = 0;
  classes.forEach((c, ci) => {
    const subjects = [...TEACHER_DEFS];
    WEEK_DAYS.forEach((day, di) => {
      const offset = (ci + di) % subjects.length;
      const today = [...subjects.slice(offset), ...subjects.slice(0, offset)];
      today.slice(0, PERIODS.length).forEach((t, pi) => {
        rows.push({
          id: `tt-${++n}`,
          classId: c.id,
          day,
          start: PERIODS[pi].start,
          end: PERIODS[pi].end,
          subject: t.subject,
          teacherId: t.id,
          room: c.room,
        });
      });
    });
  });
  return rows;
})();

// Derive each teacher's assigned classes from the timetable.
teachers.forEach((t) => {
  t.classIds = [...new Set(timetable.filter((r) => r.teacherId === t.id).map((r) => r.classId))];
});

// -------------------------------------------------------------- Attendance ----
/** ~30 days of attendance history for students and teachers (Mon–Fri only). */
function seedAttendance() {
  const records = [];
  const users = [...students, ...teachers];
  users.forEach((u) => {
    for (let d = 0; d < 30; d++) {
      const date = new Date();
      date.setDate(date.getDate() - d);
      const day = date.getDay();
      if (day === 0 || day === 6) continue; // weekend
      const seed = (parseInt(u.id.replace(/\D/g, "")) * 31 + d) % 10;
      let status = "present";
      if (seed === 0) status = "absent";
      else if (seed === 1 || seed === 2) status = "late";
      records.push({
        id: `${u.id}-${d}`,
        userId: u.id,
        classId: u.role === "student" ? u.classId : u.classIds?.[0],
        date: iso(date),
        status,
      });
    }
  });
  return records;
}
export const attendance = seedAttendance();

// ----------------------------------------------------------------- Content ----
/** Notes, books and past papers per class (grouped by subject). */
function seedContent() {
  const files = [];
  let n = 0;
  classes.forEach((c, ci) => {
    const subjects = [TEACHER_DEFS[ci % 8], TEACHER_DEFS[(ci + 3) % 8], TEACHER_DEFS[(ci + 5) % 8]];
    subjects.forEach((t, si) => {
      const base = ci * 10 + si * 3;
      files.push(
        {
          id: `f${++n}`,
          classId: c.id,
          subject: t.subject,
          title: `${t.subject} — Chapter Notes (${c.name})`,
          type: "notes",
          fileType: "pdf",
          uploadedBy: t.id,
          uploadedAt: dateOffset(-(base + 2)),
          description: "Summary notes covering the latest chapter, with worked examples.",
          sizeKb: 320 + base * 37,
        },
        {
          id: `f${++n}`,
          classId: c.id,
          subject: t.subject,
          title: `${t.subject} — Recommended Textbook`,
          type: "book",
          fileType: "pdf",
          uploadedBy: t.id,
          uploadedAt: dateOffset(-(base + 12)),
          description: "Official course textbook used across the grade level.",
          sizeKb: 4200 + base * 240,
        },
        {
          id: `f${++n}`,
          classId: c.id,
          subject: t.subject,
          title: `${t.subject} — Past Paper (Previous Term)`,
          type: "paper",
          fileType: "pdf",
          uploadedBy: t.id,
          uploadedAt: dateOffset(-(base + 40)),
          description: "Last term's examination paper for revision practice.",
          sizeKb: 380 + base * 21,
        },
      );
    });
  });
  return files;
}
export const contentFiles = seedContent();

// --------------------------------------------------------------- Homework ----
const HOMEWORK_TITLES = [
  ["Algebra Worksheet 7", "Solve problems 1–20 from the chapter review."],
  ["Essay: Importance of Literacy", "Write a 500-word argumentative essay."],
  ["Lab Report: Acids & Bases", "Complete the pH experiment write-up."],
  ["History Timeline Poster", "Create a timeline of the Industrial Revolution."],
  ["Programming Exercise 4", "Implement a sorting algorithm in your chosen language."],
  ["Physics Problem Set 3", "Work through the kinematics problem set."],
  ["Biology Diagram Sheet", "Label the cell structure diagram."],
  ["Literature Reading Journal", "Journal entry for chapters 5–8."],
  ["Chemistry Balancing Practice", "Balance 15 chemical equations."],
  ["Statistics Project Draft", "Prepare the data collection draft for your project."],
];

/** ~10 homework items with per-student submission state. */
function seedHomework() {
  const items = [];
  HOMEWORK_TITLES.forEach(([title, description], i) => {
    const klass = classes[i % classes.length];
    const subject = TEACHER_DEFS[i % 8];
    const dueIn = i < 5 ? -(i * 4 + 3) : i * 2 + 1; // past → graded, future → pending
    const hw = {
      id: `hw${i + 1}`,
      classId: klass.id,
      subject: subject.subject,
      teacherId: subject.id,
      title,
      description,
      assignedAt: dateOffset(dueIn - 5),
      dueDate: dateOffset(dueIn),
      attachment: `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`,
      submissions: [],
    };
    klass.studentIds.forEach((sid, si) => {
      const overdue = dueIn < 0;
      const seed = (parseInt(sid.replace(/\D/g, "")) + i) % 10;
      let status = "pending";
      if (overdue && seed < 8) status = seed % 2 === 0 ? "graded" : "submitted";
      else if (!overdue && seed > 7) status = "submitted";
      const submission = { studentId: sid, status };
      if (status !== "pending") {
        submission.submittedAt = dateOffset(dueIn - (si % 3));
        submission.fileName = `${sid}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;
        if (status === "graded") {
          submission.grade = pick(["A+", "A", "B+", "B", "C"]);
          submission.feedback = pick([
            "Excellent work, well done!",
            "Good effort — watch the details.",
            "Solid submission, keep it up.",
            "Please review the corrections noted.",
            "Great improvement this time.",
          ]);
        }
      }
      hw.submissions.push(submission);
    });
    items.push(hw);
  });
  return items;
}
export const homework = seedHomework();

// ------------------------------------------------------------------ Exams ----
const EXAM_DEFS = [
  { id: "e1", name: "First Term Examination", term: "Term 1", date: dateOffset(-90) },
  { id: "e2", name: "Mid-Term Examination", term: "Term 2", date: dateOffset(-45) },
  { id: "e3", name: "Final Term Examination", term: "Term 2", date: dateOffset(-5) },
];
export const exams = EXAM_DEFS.map((e) => ({ ...e, maxMarks: 100 }));

/** Exam results — one row per student × subject × exam (marks 35–100). */
export const examResults = (() => {
  const rows = [];
  let n = 0;
  exams.forEach((exam) => {
    students.forEach((s, si) => {
      const classSubjects = TEACHER_DEFS.filter((t) =>
        timetable.some((r) => r.classId === s.classId && r.teacherId === t.id),
      );
      classSubjects.forEach((t, ti) => {
        const seed = (parseInt(s.id.replace(/\D/g, "")) * 7 + ti * 3 + (n % 5)) % 20;
        const marks = Math.min(100, 55 + seed * 2 + Math.floor(rnd() * 4));
        rows.push({
          id: `r${++n}`,
          examId: exam.id,
          studentId: s.id,
          classId: s.classId,
          subject: t.subject,
          teacherId: t.id,
          marks,
          maxMarks: 100,
        });
      });
    });
  });
  return rows;
})();

// -------------------------------------------------------------------- Fees ----
const FEE_TERMS = [
  { name: "Term 1", dueDate: dateOffset(-120), amount: 1250 },
  { name: "Term 2", dueDate: dateOffset(15), amount: 1250 },
];

/** Fee records with payment history per student (Term 1 paid, Term 2 varies). */
export const fees = students
  .map((s, i) => {
    const seed = i % 10;
    const rows = FEE_TERMS.map((term, ti) => {
      const paid = ti === 0 || seed < 6; // Term 1 always settled
      const partial = ti === 1 && seed >= 6 && seed < 9;
      const amount = term.amount;
      const paidAmount = ti === 0 ? amount : partial ? Math.round(amount / 2) : paid ? amount : 0;
      const status = paidAmount >= amount ? "paid" : partial || paidAmount > 0 ? "partial" : "due";
      return {
        id: `fee-${s.id}-${ti + 1}`,
        studentId: s.id,
        term: term.name,
        amount,
        paid: paidAmount,
        dueDate: term.dueDate,
        status,
        payments:
          paidAmount > 0
            ? [{ date: dateOffset(-(110 - ti * 90 + seed)), amount: paidAmount, method: "Card" }]
            : [],
      };
    });
    return rows;
  })
  .flat();

// ----------------------------------------------------------------- Notices ----
const NOTICE_DEFS = [
  {
    title: "Welcome to the New Academic Year",
    category: "general",
    audience: "school",
    pinned: true,
    daysAgo: 12,
    body: "A warm welcome to all students, parents and teachers for the new academic year. Timetables and class assignments are now available in the portal.",
  },
  {
    title: "Parent–Teacher Meeting Scheduled",
    category: "event",
    audience: "school",
    pinned: true,
    daysAgo: 8,
    body: "The first parent–teacher meeting of the term will be held in the main hall. Please confirm your attendance through the parent portal.",
  },
  {
    title: "Final Term Examination Timetable Released",
    category: "exam",
    audience: "school",
    pinned: false,
    daysAgo: 6,
    body: "The final term examination schedule is now published. Students should collect their hall tickets from the admin office.",
  },
  {
    title: "Fee Payment Deadline Approaching",
    category: "fee",
    audience: "school",
    pinned: false,
    daysAgo: 5,
    body: "Term 2 fee payments are due by the 15th. Payments can be made online through the parent portal.",
  },
  {
    title: "School Annual Sports Day",
    category: "event",
    audience: "school",
    pinned: false,
    daysAgo: 3,
    body: "Sports Day will be held on the school grounds. Parents are welcome to attend and support their children.",
  },
  {
    title: "Library Extended Hours During Exams",
    category: "general",
    audience: "school",
    pinned: false,
    daysAgo: 2,
    body: "The library will remain open until 6 PM during the examination period to support revision.",
  },
  {
    title: "Class Trip — Science Museum",
    category: "event",
    audience: "class",
    classId: "c5",
    pinned: false,
    daysAgo: 7,
    body: "Grade 11 Science students will visit the City Science Museum next Friday. Permission slips are due by Wednesday.",
  },
  {
    title: "Chemistry Practical Rescheduled",
    category: "exam",
    audience: "class",
    classId: "c5",
    pinned: false,
    daysAgo: 4,
    body: "The chemistry practical assessment has been moved to the following week. Updated schedule will be shared in class.",
  },
  {
    title: "New Books Arrived in Library",
    category: "general",
    audience: "class",
    classId: "c1",
    pinned: false,
    daysAgo: 3,
    body: "The latest English literature titles have arrived. Grade 9 students can borrow them from Monday.",
  },
  {
    title: "Reminder: Homework Submission",
    category: "general",
    audience: "class",
    classId: "c2",
    pinned: false,
    daysAgo: 1,
    body: "Students are reminded to submit outstanding homework through the portal before the weekend.",
  },
];

export const notices = NOTICE_DEFS.map((n, i) => ({
  id: `n${i + 1}`,
  title: n.title,
  body: n.body,
  category: n.category,
  audience: n.audience,
  classId: n.classId ?? null,
  postedBy: n.audience === "school" ? "School Administration" : teachers[(i * 3) % 8].name,
  postedAt: dateOffset(-n.daysAgo),
  pinned: n.pinned ?? false,
}));

// ------------------------------------------------------------ Lesson plans ----
/** Simple weekly lesson plans per teacher. */
export const lessonPlans = (() => {
  const plans = [];
  let n = 0;
  teachers.forEach((t, ti) => {
    t.classIds.slice(0, 2).forEach((classId, ci) => {
      const week = ti + ci + 1;
      plans.push({
        id: `lp${++n}`,
        teacherId: t.id,
        classId,
        subject: t.subject,
        title: `${t.subject} — Week ${week} Plan`,
        weekOf: dateOffset(-(7 - week)),
        objectives: `Students will be able to apply ${t.subject.toLowerCase()} concepts to solve problems and explain their reasoning.`,
        activities: pick([
          "Guided practice, group work and a short quiz.",
          "Lecture, worked examples and worksheet.",
          "Lab session followed by peer review.",
          "Discussion, case study and reflection task.",
        ]),
        resources: "Textbook chapters, slide deck and practice sheets.",
        createdAt: dateOffset(-(10 - week)),
      });
    });
  });
  return plans;
})();

// --------------------------------------------------------------- Messages ----
/** Parent ↔ teacher message threads (mock). Thread = one parent + one teacher + one child. */
export const messages = (() => {
  const rows = [];
  let n = 0;
  const sampleParents = parents.slice(0, 6);
  sampleParents.forEach((parent, pi) => {
    const child = students.find((s) => parent.childIds.includes(s.id));
    if (!child) return;
    const classTeacher = classes.find((c) => c.id === child.classId);
    const teacher = teachers.find((t) => t.id === classTeacher?.teacherId) ?? teachers[0];
    const threadId = `th-${parent.id}-${teacher.id}-${child.id}`;
    const t1 = dateOffset(-(pi + 2));
    const t2 = dateOffset(-(pi + 1));
    const t3 = dateOffset(-pi);
    rows.push(
      {
        id: `m${++n}`,
        threadId,
        parentId: parent.id,
        teacherId: teacher.id,
        studentId: child.id,
        sender: "parent",
        from: parent.name,
        to: teacher.name,
        body: `Hello ${teacher.name.split(" ")[0]}, I'd like to check in on ${child.name}'s progress in ${teacher.subject}.`,
        sentAt: t1,
        read: true,
      },
      {
        id: `m${++n}`,
        threadId,
        parentId: parent.id,
        teacherId: teacher.id,
        studentId: child.id,
        sender: "teacher",
        from: teacher.name,
        to: parent.name,
        body: `Hi ${parent.name.split(" ")[0]}, ${child.name.split(" ")[0]} is doing well. Attendance has been consistent and recent work is on track.`,
        sentAt: t1,
        read: true,
      },
      {
        id: `m${++n}`,
        threadId,
        parentId: parent.id,
        teacherId: teacher.id,
        studentId: child.id,
        sender: "parent",
        from: parent.name,
        to: teacher.name,
        body: `Thank you! Is there anything we should focus on at home?`,
        sentAt: t2,
        read: true,
      },
      {
        id: `m${++n}`,
        threadId,
        parentId: parent.id,
        teacherId: teacher.id,
        studentId: child.id,
        sender: "teacher",
        from: teacher.name,
        to: parent.name,
        body: `A little extra revision of the recent chapter before the next assessment would help.`,
        sentAt: t3,
        read: pi === 0 ? false : true,
      },
    );
  });
  return rows;
})();

// --------------------------------------------------------- Demo accounts ----
export const demoAccounts = {
  student: { id: "s1", email: "ava.thompson@student.school.edu", password: "student123" },
  teacher: { id: "t1", email: "sarah.mitchell@school.edu", password: "teacher123" },
  parent: { id: "p1", email: "robert.thompson@parent.school.edu", password: "parent123" },
};
