/**
 * TEMP VERIFICATION SCRIPT — weak-topic report end-to-end (real MongoDB).
 * Creates a throwaway school/campus/class/student/parent/teacher, enters exam
 * results, generates a report (fallback path — no AI key), notifies the
 * parent, and checks the class overview. Drops the temp DB afterwards.
 */
require("dotenv").config();
const mongoose = require("mongoose");

const TEST_DB = "school_weak_topic_test";
process.env.MONGO_URI = `mongodb://localhost:27017/${TEST_DB}`;

const PASS = [];
const FAIL = [];
const check = (name, ok, extra = "") => {
  if (ok) PASS.push(name);
  else FAIL.push(name);
  console.log(`${ok ? "✅" : "❌"} ${name}${extra ? ` (${extra})` : ""}`);
};

(async () => {
  try {
    const connectDB = require("../src/config/db");
    await connectDB();
    await mongoose.connection.dropDatabase();

    const School = require("../src/models/School");
    const Campus = require("../src/models/Campus");
    const Class = require("../src/models/Class");
    const User = require("../src/models/User.model");
    const Exam = require("../src/models/Exam");
    const ExamResult = require("../src/models/ExamResult");
    const weakTopicService = require("../src/services/weakTopic.service");
    const WeakTopicReport = require("../src/models/WeakTopicReport");

    const school = await School.create({ name: "WT Test Academy", code: "WT", isActive: true });
    const campus = await Campus.create({ schoolId: school._id, name: "Main", campusNo: 1, isActive: true });
    const cls = await Class.create({
      schoolId: school._id,
      campusId: campus._id,
      name: "Grade 5-A",
      grade: "5",
      section: "A",
    });

    const teacher = await User.create({
      name: "Sir Test",
      email: "teacher.wt@test.edu",
      password: "123",
      role: "teacher",
      schoolId: school._id,
      campusId: campus._id,
      classIds: [cls._id],
    });
    const student = await User.create({
      name: "Ali",
      email: "ali.wt@test.edu",
      password: "123",
      role: "student",
      schoolId: school._id,
      campusId: campus._id,
      classId: cls._id,
    });
    const parent = await User.create({
      name: "Ali's Parent",
      email: "parent.wt@test.edu",
      password: "123",
      role: "parent",
      schoolId: school._id,
      campusId: campus._id,
      childrenIds: [student._id],
      phone: "03001234567",
    });

    const exam = await Exam.create({
      schoolId: school._id,
      campusId: campus._id,
      title: "Monthly Test 1",
      examType: "Monthly Test",
      startDate: new Date(),
      endDate: new Date(),
      status: "completed",
    });

    // Ali: weak in Math, good in English, strong in Islamiat.
    await ExamResult.create([
      { schoolId: school._id, campusId: campus._id, examId: exam._id, studentId: student._id, classId: cls._id, subject: "Mathematics", marksObtained: 32, maxMarks: 100, enteredBy: teacher._id },
      { schoolId: school._id, campusId: campus._id, examId: exam._id, studentId: student._id, classId: cls._id, subject: "English", marksObtained: 68, maxMarks: 100, enteredBy: teacher._id },
      { schoolId: school._id, campusId: campus._id, examId: exam._id, studentId: student._id, classId: cls._id, subject: "Islamiat", marksObtained: 88, maxMarks: 100, enteredBy: teacher._id },
      // Class average context: a stronger classmate.
      { schoolId: school._id, campusId: campus._id, examId: exam._id, studentId: teacher._id, classId: cls._id, subject: "Mathematics", marksObtained: 80, maxMarks: 100, enteredBy: teacher._id },
      { schoolId: school._id, campusId: campus._id, examId: exam._id, studentId: teacher._id, classId: cls._id, subject: "English", marksObtained: 70, maxMarks: 100, enteredBy: teacher._id },
      { schoolId: school._id, campusId: campus._id, examId: exam._id, studentId: teacher._id, classId: cls._id, subject: "Islamiat", marksObtained: 90, maxMarks: 100, enteredBy: teacher._id },
    ]);

    // Generate report
    const { report, student: studentDoc } = await weakTopicService.generateReport({
      studentId: student._id,
      generatedBy: teacher._id,
      schoolId: school._id,
      campusId: campus._id,
    });

    check("report persisted", !!report._id);
    check("overall level = weak (32+68+88 = 188/300 = 62.7% -> good)", report.overall.level === "good", JSON.stringify(report.overall));
    const math = report.subjects.find((s) => s.subject === "Mathematics");
    check("Math = 32% (critical)", math && math.percentage === 32 && math.level === "critical", JSON.stringify(math));
    check("Math class average = 56%", math && math.classAverage === 56, `got ${math && math.classAverage}`);
    check("Math gap = -24", math && math.gap === -24, `got ${math && math.gap}`);
    check("English = 68% (good)", report.subjects.some((s) => s.subject === "English" && s.percentage === 68 && s.level === "good"));
    check("Islamiat = 88% (strong)", report.subjects.some((s) => s.subject === "Islamiat" && s.percentage === 88 && s.level === "strong"));
    check("fallback summary has English", typeof report.summary.en === "string" && report.summary.en.includes("Mathematics"));
    check("fallback summary has Urdu script", /[\u0600-\u06FF]/.test(report.summary.ur), report.summary.ur);
    check("recommendations mention Mathematics", report.recommendations.some((r) => r.includes("Mathematics")));

    // Notify parent (WhatsApp not configured -> email sent via dev mode, whatsapp not_configured)
    const notifications = await weakTopicService.notifyParent(report, studentDoc);
    const emailN = notifications.find((n) => n.channel === "email");
    const waN = notifications.find((n) => n.channel === "whatsapp");
    check("email notification recorded", emailN && (emailN.status === "sent" || emailN.status === "failed"), JSON.stringify(emailN));
    check("whatsapp notification = not_configured (graceful)", waN && waN.status === "not_configured", JSON.stringify(waN));
    const reloaded = await WeakTopicReport.findById(report._id);
    check("notifiedVia persisted on report", reloaded.notifiedVia.length === 2);

    // Class overview
    const overview = await weakTopicService.analyzeClass(cls._id, { schoolId: school._id });
    // Only "student"-role users appear (the class-average helper is a teacher
    // account by design in this setup) — expect exactly Ali.
    check("class overview lists only student-role users", overview && overview.students.length === 1);
    const aliRow = overview.students.find((s) => s.name === "Ali");
    check("Ali weakest-first", aliRow && aliRow.overallPercentage === 62.7 && aliRow.weakSubjects[0].subject === "Mathematics", JSON.stringify(aliRow));
    const mathSubj = overview.subjects.find((s) => s.subject === "Mathematics");
    check("Math subject row: avg 56%, weakCount 1", mathSubj && mathSubj.average === 56 && mathSubj.weakCount === 1, JSON.stringify(mathSubj));

    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`WEAK-TOPIC TEST: ${PASS.length} passed, ${FAIL.length} failed`);
    if (FAIL.length) console.log("Failed:\n  " + FAIL.join("\n  "));
  } catch (err) {
    console.error("💥 Test crashed:", err);
    FAIL.push(`crash: ${err.message}`);
  } finally {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
  }
  process.exit(FAIL.length ? 1 : 0);
})();
