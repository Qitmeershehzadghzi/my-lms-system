/**
 * Database seed — creates a demo school with everything the admin panel and the
 * student/teacher/parent frontend expect:
 *
 *   superadmin@school.edu  / admin123   (Super Admin)
 *   admin@school.edu       / admin123   (Admin)
 *   principal@school.edu   / admin123   (Principal)
 *   teacherN@school.edu    / password123 (teachers, N = 1..8)
 *   studentN@school.edu    / password123 (students, N = 1..30)
 *   parentN@school.edu     / password123 (parents, N = 1..12)
 *
 * Run with:  npm run seed   (from the backend folder)
 */
require("dotenv").config();
const connectDB = require("./config/db");
const School = require("./models/School.model");
const User = require("./models/User.model");
const Class = require("./models/Class.model");
const { AcademicYear, Leave } = require("./models/AcademicYear.model");
const { FeeStructure, FeeRecord } = require("./models/Fee.model");
const { Exam, Result } = require("./models/Exam.model");
const Notice = require("./models/Notice.model");
const Timetable = require("./models/Timetable.model");
const Content = require("./models/Content.model");
const Attendance = require("./models/Attendance.model");
const { generateUniqueQrString } = require("./services/qr.service");

const SUBJECTS = ["Mathematics", "Physics", "Chemistry", "Biology", "English", "History", "Computer Science", "Physical Education"];
const TERMS = ["Term 1", "Term 2"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const iso = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
};

async function seed() {
  await connectDB();
  console.log("Clearing existing data…");
  await Promise.all([
    School.deleteMany({}),
    User.deleteMany({}),
    Class.deleteMany({}),
    AcademicYear.deleteMany({}),
    Leave.deleteMany({}),
    FeeStructure.deleteMany({}),
    FeeRecord.deleteMany({}),
    Exam.deleteMany({}),
    Result.deleteMany({}),
    Notice.deleteMany({}),
    Timetable.deleteMany({}),
    Content.deleteMany({}),
    Attendance.deleteMany({}),
  ]);

  // 1. School + admins
  const school = await School.create({
    name: "Springfield International School",
    tagline: "Knowledge · Growth · Excellence",
    city: "Springfield",
    address: "1 Education Way, Knowledge City",
    contactEmail: "info@school.edu",
    contactPhone: "+1 (555) 010-2000",
  });

  await User.create([
    { name: "Daniel Wright", email: "superadmin@school.edu", password: "admin123", role: "superadmin" },
    { name: "Priya Sharma", email: "admin@school.edu", password: "admin123", role: "admin", schoolId: school._id },
    { name: "Marcus Lee", email: "principal@school.edu", password: "admin123", role: "principal", schoolId: school._id },
  ]);
  console.log("✓ School + admins");

  // 2. Classes
  const classDefs = [
    { name: "Grade 6", level: "Middle School", room: "Room 101" },
    { name: "Grade 7", level: "Middle School", room: "Room 102" },
    { name: "Grade 8", level: "Middle School", room: "Room 103" },
    { name: "Grade 9", level: "High School", room: "Lab A" },
    { name: "Grade 10", level: "High School", room: "Lab B" },
    { name: "Grade 11", level: "High School", room: "Room 201" },
  ];
  const classes = await Class.create(
    classDefs.map((c) => ({ ...c, schoolId: school._id, teacherIds: [] }))
  );

  // 3. Teachers
  const teachers = await User.create(
    SUBJECTS.map((subject, i) => {
      const assigned = classes.filter((c, ci) => (i + ci) % 3 === 0 || ci === i % classes.length).map((c) => c._id);
      return {
        name: ["Ms.", "Mr.", "Dr."][i % 3] + " " + ["Ava Thompson", "Liam Patel", "Sophia Garcia", "Noah Kim", "Mia Johnson", "Ethan Chen", "Isabella Martinez", "Lucas Brown"][i],
        email: `teacher${i + 1}@school.edu`,
        password: "password123",
        role: "teacher",
        schoolId: school._id,
        subject,
        classIds: assigned,
        employeeId: `EMP-${1001 + i}`,
        phone: `+1 (555) 2${String(100 + i)}-${String(1000 + i * 7).slice(0, 4)}`,
        status: "active",
        qrCode: generateUniqueQrString(),
      };
    })
  );
  // Assign teachers to classes + class.teacherIds
  const classTeacherMap = {};
  teachers.forEach((t) => t.classIds.forEach((cid) => { (classTeacherMap[cid] ||= []).push(t._id); }));
  await Promise.all(
    Object.entries(classTeacherMap).map(([cid, ids]) =>
      Class.findByIdAndUpdate(cid, { $addToSet: { teacherIds: { $each: ids } }, teacherId: ids[0] })
    )
  );
  console.log("✓ Teachers");

  // 4. Parents
  const parents = await User.create(
    Array.from({ length: 12 }, (_, i) => ({
      name: ["Ava Patel", "Liam Chen", "Sophia Johnson", "Noah Davis", "Mia Wilson", "Ethan Moore", "Isabella Lee", "Lucas Perez", "Amelia White", "Mason Clark", "Harper Lewis", "Elijah Walker"][i],
      email: `parent${i + 1}@school.edu`,
      password: "password123",
      role: "parent",
      schoolId: school._id,
      phone: `+1 (555) 3${String(100 + i)}-${String(2000 + i * 13).slice(0, 4)}`,
      occupation: ["Engineer", "Teacher", "Business Owner", "Physician", "Accountant", "Designer", "Consultant", "Nurse", "Software Developer", "Retail Manager", "Architect", "Chef"][i],
      status: "active",
    }))
  );
  console.log("✓ Parents");

  // 5. Students (first 30 link 1:1 with parents p1–p12 in a cycle)
  const students = await User.create(
    Array.from({ length: 30 }, (_, i) => {
      const cls = classes[i % classes.length];
      const parent = parents[i % parents.length];
      return {
        name: ["Emma", "Oliver", "Ava", "Jack", "Sophia", "Leo", "Mia", "Ryan", "Isabella", "Noah", "Amelia", "Ethan", "Harper", "Mason", "Lily", "Lucas", "Chloe", "Henry", "Grace", "Samuel", "Zoe", "David", "Nora", "Matthew", "Ruby", "Andrew", "Stella", "Owen", "Eleanor", "Caleb"][i] + " " + parent.name.split(" ")[1],
        email: `student${i + 1}@school.edu`,
        password: "password123",
        role: "student",
        schoolId: school._id,
        classId: cls._id,
        parentId: parent._id,
        guardian: parent.name,
        rollNo: `STU-${String(i + 1).padStart(3, "0")}`,
        phone: `+1 (555) 4${String(100 + i)}-${String(3000 + i * 17).slice(0, 4)}`,
        status: i % 10 === 9 ? "inactive" : "active",
        qrCode: generateUniqueQrString(),
      };
    })
  );
  // Link students into classes + parents
  await Promise.all(students.map((s) => User.findByIdAndUpdate(s.parentId, { $addToSet: { childIds: s._id } })));
  const studentClassMap = {};
  students.forEach((s) => { (studentClassMap[s.classId] ||= []).push(s._id); });
  await Promise.all(
    Object.entries(studentClassMap).map(([cid, ids]) =>
      Class.findByIdAndUpdate(cid, { $addToSet: { studentIds: { $each: ids } } })
    )
  );
  console.log("✓ Students");

  // 6. Staff
  const staff = await User.create([
    { name: "Evelyn Brooks", position: "Office Manager", department: "Administration" },
    { name: "Nathan Cole", position: "Accountant", department: "Finance" },
    { name: "Clara Nguyen", position: "Librarian", department: "Library" },
    { name: "Marcus Reed", position: "IT Technician", department: "Technology" },
    { name: "Priya Shah", position: "Counselor", department: "Student Services" },
    { name: "Owen Foster", position: "Security Officer", department: "Operations" },
  ].map((s, i) => ({
    ...s,
    email: `staff${i + 1}@school.edu`,
    password: "password123",
    role: "staff",
    schoolId: school._id,
    phone: `+1 (555) 5${String(100 + i)}-${String(4000 + i * 11).slice(0, 4)}`,
    status: i === 5 ? "inactive" : "active",
    qrCode: generateUniqueQrString(),
  })));
  console.log("✓ Staff");

  // 7. Academic years + leave requests
  await AcademicYear.create([
    { schoolId: school._id, name: "2024–2025", startDate: "2024-09-01", endDate: "2025-06-30", current: false },
    { schoolId: school._id, name: "2025–2026", startDate: "2025-09-01", endDate: "2026-06-30", current: true },
  ]);
  await Leave.create([
    { schoolId: school._id, staffId: teachers[1]._id, type: "sick", startDate: iso(daysAgo(2)), endDate: iso(daysAgo(1)), reason: "Flu and fever, advised rest by doctor.", status: "pending" },
    { schoolId: school._id, staffId: teachers[3]._id, type: "casual", startDate: iso(daysAgo(-3)), endDate: iso(daysAgo(-1)), reason: "Family function out of town.", status: "approved" },
    { schoolId: school._id, staffId: staff[0]._id, type: "annual", startDate: iso(daysAgo(-10)), endDate: iso(daysAgo(-4)), reason: "Annual vacation.", status: "approved" },
    { schoolId: school._id, staffId: teachers[5]._id, type: "casual", startDate: iso(daysAgo(5)), endDate: iso(daysAgo(5)), reason: "Personal errand.", status: "pending" },
    { schoolId: school._id, staffId: staff[2]._id, type: "sick", startDate: iso(daysAgo(1)), endDate: iso(daysAgo(1)), reason: "Migraine.", status: "pending" },
  ]);

  // 8. Fee structure + records
  const feeStructure = [];
  classes.forEach((cls, ci) => {
    TERMS.forEach((term, ti) => {
      feeStructure.push({ schoolId: school._id, classId: cls._id, term, amount: 4200 + ci * 350, dueDate: daysAgo(ti === 0 ? 15 - ci : -(45 - ci)) });
    });
  });
  await FeeStructure.create(feeStructure.map(({ dueDate, ...f }) => f));
  const structureLookup = new Map(feeStructure.map((s) => [`${s.classId}-${s.term}`, s.amount]));

  const feeRecords = [];
  students.forEach((s, si) => {
    TERMS.forEach((term, ti) => {
      const amount = structureLookup.get(`${s.classId}-${term}`) ?? 4200;
      const overdue = ti === 0;
      const roll = Math.random();
      const paid = overdue ? (roll > 0.22 ? amount : roll > 0.08 ? Math.round(amount * 0.5) : 0) : roll > 0.7 ? amount : roll > 0.35 ? Math.round(amount * 0.6) : 0;
      const payments = [];
      if (paid > 0) {
        payments.push({
          date: iso(daysAgo(5 + ((si + ti) % 50))),
          amount: Math.min(paid, Math.round(amount * 0.5)),
          method: ["cash", "card", "bank"][(si + ti) % 3],
          reference: `CHL-${1000 + si * 3 + ti}`,
        });
        if (paid > payments[0].amount) {
          payments.push({
            date: iso(daysAgo(1 + ((si + ti) % 18))),
            amount: paid - payments[0].amount,
            method: ["cash", "card", "bank"][(si + ti + 1) % 3],
            reference: `CHL-${2000 + si * 3 + ti}`,
          });
        }
      }
      feeRecords.push({
        schoolId: school._id,
        studentId: s._id,
        term,
        totalAmount: amount,
        paid,
        status: paid >= amount ? "paid" : paid > 0 ? "partial" : "due",
        dueDate: iso(daysAgo(overdue ? 15 - (si % 12) : -(45 - (si % 12)))),
        payments,
      });
    });
  });
  await FeeRecord.create(feeRecords);
  console.log("✓ Fees");

  // 9. Exams + a couple of results
  const exams = await Exam.create([
    { schoolId: school._id, name: "Term 1 Midterm", term: "Term 1", date: iso(daysAgo(75)), published: true },
    { schoolId: school._id, name: "Term 1 Final", term: "Term 1", date: iso(daysAgo(30)), published: true },
    { schoolId: school._id, name: "Term 2 Midterm", term: "Term 2", date: iso(daysAgo(5)), published: false },
  ]);
  const results = [];
  exams.slice(0, 2).forEach((exam) => {
    students.filter((s) => s.status === "active").forEach((s) => {
      const classSubjects = teachers
        .filter((t) => t.classIds.some((cid) => String(cid) === String(s.classId)))
        .map((t) => t.subject);
      classSubjects.slice(0, 5).forEach((subject, subjIdx) => {
        results.push({
          schoolId: school._id,
          examId: exam._id,
          studentId: s._id,
          classId: s.classId,
          subject,
          teacherId: teachers.find((t) => t.subject === subject)?._id,
          marks: 52 + ((subjIdx * 7 + results.length) % 47),
          maxMarks: 100,
        });
      });
    });
  });
  await Result.create(results);
  console.log("✓ Exams + results");

  // 10. Notices
  await Notice.create([
    { schoolId: school._id, title: "Midterm Exam Timetable Published", body: "The midterm exam timetable has been published. Please review your subject schedule and arrive ten minutes early on exam days.", category: "exam", audience: "school", pinned: true, postedBy: school._id, author: "School Office" },
    { schoolId: school._id, title: "Annual Open House Invitation", body: "Parents are invited to attend the annual open house this Saturday. Classroom exhibitions start at 10:00 AM in the main hall.", category: "event", audience: "school", pinned: false, postedBy: school._id, author: "Principal's Office" },
    { schoolId: school._id, title: "Fee Payment Reminder", body: "Reminder: term fees are due by the end of this month. Late payments will incur a small surcharge.", category: "fee", audience: "school", pinned: true, postedBy: school._id, author: "School Office" },
    { schoolId: school._id, title: "Winter Sports Week", body: "The winter sports week begins next Monday. Students should bring their sports kits on scheduled days.", category: "event", audience: "class", classId: classes[3]._id, pinned: false, postedBy: school._id, author: "Principal's Office" },
    { schoolId: school._id, title: "Debate Team Wins Regional Title", body: "Congratulations to the debate team for winning the regional championship this weekend!", category: "general", audience: "school", pinned: false, postedBy: school._id, author: "School Office" },
  ]);
  console.log("✓ Notices");

  // 11. Timetable — one slot per class/day/period (periods 1–5)
  const timetable = [];
  classes.forEach((cls, ci) => {
    DAYS.forEach((day) => {
      for (let period = 1; period <= 5; period++) {
        const teacher = teachers[(ci + day.length + period) % teachers.length];
        const startMin = 8 * 60 + (period - 1) * 40;
        const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
        timetable.push({
          schoolId: school._id,
          classId: cls._id,
          teacherId: teacher._id,
          day,
          period,
          subject: teacher.subject,
          start: fmt(startMin),
          end: fmt(startMin + 40),
        });
      }
    });
  });
  await Timetable.create(timetable);
  console.log("✓ Timetable");

  // 12. Content — a few approved files per class
  const contentTitles = ["Algebra Fundamentals — Chapter 3", "Physics Lab Manual", "Chemistry Past Paper 2025", "English Essay Writing Guide", "World History Timeline Handout", "Biology Diagrams Workbook"];
  await Content.create(
    contentTitles.map((title, i) => ({
      schoolId: school._id,
      classId: classes[i % classes.length]._id,
      title,
      type: ["notes", "paper", "book"][i % 3],
      url: "",
      uploadedBy: teachers[i % teachers.length]._id,
      uploadedByName: teachers[i % teachers.length].name,
      approval: i === 5 ? "pending" : "approved",
      sizeKb: 320 + i * 240,
    }))
  );
  console.log("✓ Content");

  // 13. Attendance — last 14 days (weekdays) for active students + staff
  const attendance = [];
  for (let d = 13; d >= 0; d--) {
    const day = daysAgo(d);
    if (day.getDay() === 0 || day.getDay() === 6) continue; // skip weekends
    const dateStr = iso(day);
    students.filter((s) => s.status === "active").forEach((s, i) => {
      const roll = Math.random();
      attendance.push({
        schoolId: school._id,
        personId: s._id,
        personType: "student",
        classId: s.classId,
        date: dateStr,
        time: `08:${String((i + d) % 60).padStart(2, "0")}`,
        status: roll > 0.14 ? "present" : roll > 0.06 ? "late" : "absent",
        method: "qr",
      });
    });
    staff.filter((s) => s.status === "active").forEach((s) => {
      attendance.push({
        schoolId: school._id,
        personId: s._id,
        personType: "staff",
        classId: null,
        date: dateStr,
        time: "08:30",
        status: Math.random() > 0.12 ? "present" : "absent",
        method: "qr",
      });
    });
  }
  await Attendance.create(attendance);
  console.log("✓ Attendance");

  console.log("\n===== SEED COMPLETE =====");
  console.log("Admin panel logins (role selector on the login page):");
  console.log("  Super Admin  → superadmin@school.edu / admin123");
  console.log("  Admin        → admin@school.edu / admin123");
  console.log("  Principal    → principal@school.edu / admin123");
  console.log("Student/teacher/parent portal logins (password: password123):");
  console.log("  student1@school.edu … student30@school.edu");
  console.log("  teacher1@school.edu … teacher8@school.edu");
  console.log("  parent1@school.edu … parent12@school.edu");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
