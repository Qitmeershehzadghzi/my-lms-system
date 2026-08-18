/**
 * UNIT & INTEGRATION TEST: PAKISTANI COMMUNICATION TEMPLATES & URDU REPORT CARDS
 */
const {
  URDU_SUBJECTS_MAP,
  getBilingualSubject,
  getGradeEvaluation,
  buildWhatsAppFeeReminder,
  buildWhatsAppAbsenceAlert,
} = require("../src/services/templates/communicationTemplates");

const { generateReportCardPdf } = require("../src/services/reportCardPdf.service");
const whatsapp = require("../src/services/whatsapp.service");

async function runTests() {
  console.log("=== 1. Testing WhatsApp Fee Reminder Template ===");
  const feeMsg = buildWhatsAppFeeReminder({
    schoolName: "The Educators Grammar School",
    studentName: "Muhammad Abdullah",
    grNumber: "ED-2041",
    className: "Grade 9-B",
    month: "August 2026",
    currentFee: 4000,
    arrears: 3500,
    totalDue: 7500,
    dueDate: "2026-08-15",
    lateFee: 250,
  });

  console.log(feeMsg);
  if (!feeMsg.includes("Muhammad Abdullah") || !feeMsg.includes("PKR 7,500") || !feeMsg.includes("فیس یاددہانی")) {
    throw new Error("Fee reminder template string interpolation failed");
  }
  console.log("✅ WhatsApp fee reminder template test passed!\n");

  console.log("=== 2. Testing WhatsApp Attendance Absence Alert Template ===");
  const absMsg = buildWhatsAppAbsenceAlert({
    schoolName: "Army Public School & College",
    studentName: "Ayesha Bibi",
    grNumber: "APS-5501",
    className: "Grade 7-Green",
    date: new Date("2026-08-17"),
  });

  console.log(absMsg);
  if (!absMsg.includes("Ayesha Bibi") || !absMsg.includes("غیر حاضری کی اطلاع") || !absMsg.includes("ABSENT")) {
    throw new Error("Absence alert template failed");
  }
  console.log("✅ WhatsApp absence alert template test passed!\n");

  console.log("=== 3. Testing Pakistani Urdu Curriculum Subjects & Evaluations ===");
  const math = getBilingualSubject("mathematics");
  const pak = getBilingualSubject("Pakistan Studies");
  const islam = getBilingualSubject("Islamiat");

  console.log("Mathematics:", math);
  console.log("Pak Studies:", pak);
  console.log("Islamiyat:", islam);

  if (!math.ur.includes("ریاضی") || !pak.ur.includes("مطالعہ پاکستان") || !islam.ur.includes("اسلامیات")) {
    throw new Error("Bilingual Urdu subject dictionary failed");
  }

  const evalA = getGradeEvaluation("A+");
  console.log("Grade A+ Remarks:", evalA);
  if (!evalA.ur.includes("شاندار")) {
    throw new Error("Grade evaluation remarks failed");
  }
  console.log("✅ Pakistani Urdu curriculum dictionary verified!\n");

  console.log("=== 4. Testing Official Urdu-Ready Report Card PDF Generation ===");
  const mockStudent = { name: "Zaid Khan", grNumber: "ZK-991", parentName: "Tariq Khan" };
  const mockClass = { name: "Senior Section", grade: "10", section: "A" };
  const mockExam = { title: "Mid-Term Examination 2026", examType: "Midterm" };
  const mockSchool = { name: "Beaconhouse Cambridge Campus", city: "Lahore" };
  const mockCampus = { name: "Garden Town Campus", campusNo: 1 };
  const mockResults = [
    { subject: "English", maxMarks: 100, marksObtained: 88, grade: "A" },
    { subject: "Urdu", maxMarks: 100, marksObtained: 82, grade: "A" },
    { subject: "Mathematics", maxMarks: 100, marksObtained: 96, grade: "A+" },
    { subject: "Physics", maxMarks: 100, marksObtained: 91, grade: "A+" },
    { subject: "Chemistry", maxMarks: 100, marksObtained: 84, grade: "A" },
    { subject: "Computer Science", maxMarks: 100, marksObtained: 95, grade: "A+" },
    { subject: "Islamiyat", maxMarks: 50, marksObtained: 48, grade: "A+" },
    { subject: "Pakistan Studies", maxMarks: 50, marksObtained: 44, grade: "A" },
  ];

  const pdfBuffer = await generateReportCardPdf({
    student: mockStudent,
    classObj: mockClass,
    exam: mockExam,
    results: mockResults,
    school: mockSchool,
    campus: mockCampus,
    rank: 1,
    totalStudents: 38,
  });

  console.log("Report Card PDF buffer size:", pdfBuffer.length, "bytes");
  if (!Buffer.isBuffer(pdfBuffer) || pdfBuffer.length < 1000) {
    throw new Error("Report card PDF generation failed or returned invalid buffer");
  }
  console.log("✅ Urdu-Ready Report Card PDF generated successfully!\n");

  console.log("🎉 ALL COMMUNICATION & REPORTING TEMPLATE TESTS PASSED WITH 100% SUCCESS!");
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
