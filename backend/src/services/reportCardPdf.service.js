const PDFDocument = require("pdfkit");
const { getBilingualSubject, getGradeEvaluation } = require("./templates/communicationTemplates");

/**
 * REPORT CARD PDF SERVICE — Generates official Pakistani Terminal / Midterm Result Cards (A4 Portrait).
 * Includes bilingual Pakistani curriculum subjects and grade-wise Urdu teacher evaluations.
 */

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 30;

const formatDate = (d) => {
  if (!d) return "—";
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? "—" : dt.toISOString().split("T")[0];
};

/**
 * Generates an official Pakistani Report Card PDF buffer.
 * @param {object} params
 * @param {object} params.student - User document (student)
 * @param {object} params.classObj - Class document
 * @param {object} params.exam - Exam document
 * @param {Array} params.results - Array of ExamResult documents with subject, marksObtained, maxMarks, grade
 * @param {object} params.school - School document
 * @param {object} params.campus - Campus document
 * @param {number} params.rank - Optional class rank
 * @param {number} params.totalStudents - Optional total students in class
 * @returns {Promise<Buffer>}
 */
const generateReportCardPdf = ({
  student,
  classObj,
  exam,
  results = [],
  school,
  campus,
  rank = 1,
  totalStudents = 1,
}) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [PAGE_W, PAGE_H], margin: MARGIN });
    const chunks = [];

    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const usableW = PAGE_W - MARGIN * 2;

    // ── Outer Border ──
    doc.rect(MARGIN, MARGIN, usableW, PAGE_H - MARGIN * 2).lineWidth(1.5).strokeColor("#0f766e").stroke();
    doc.rect(MARGIN + 3, MARGIN + 3, usableW - 6, PAGE_H - MARGIN * 2 - 6).lineWidth(0.5).strokeColor("#cbd5e1").stroke();

    // ── Top School Header ──
    const schoolName = school?.name || "Digitalize School System";
    const campusTitle = campus ? `${campus.name} (Campus ${campus.campusNo || 1})` : "Main Campus";
    const city = school?.city ? ` • ${school.city}` : "";

    doc.rect(MARGIN + 4, MARGIN + 4, usableW - 8, 54).fill("#0f766e");
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(15);
    doc.text(schoolName.toUpperCase(), MARGIN, MARGIN + 12, { width: usableW, align: "center" });

    doc.font("Helvetica").fontSize(8.5).fillColor("#e6fffa");
    doc.text(`${campusTitle}${city} • Academic Session 2025–2026`, MARGIN, MARGIN + 32, { width: usableW, align: "center" });

    // ── Title Badge ──
    const examTitle = exam?.title || "Terminal Examination";
    doc.rect(MARGIN + (usableW - 220) / 2, MARGIN + 46, 220, 18).fillAndStroke("#ffffff", "#0f766e");
    doc.fillColor("#0f766e").font("Helvetica-Bold").fontSize(9);
    doc.text(`OFFICIAL RESULT CARD • ${examTitle.toUpperCase()}`, MARGIN + (usableW - 220) / 2, MARGIN + 51, {
      width: 220,
      align: "center",
    });

    // ── Student Info Box ──
    const infoY = MARGIN + 72;
    doc.rect(MARGIN + 12, infoY, usableW - 24, 60).fillAndStroke("#f8fafc", "#e2e8f0");

    const col1X = MARGIN + 20;
    const col2X = MARGIN + usableW / 2 + 10;

    const renderMetaItem = (x, y, label, value) => {
      doc.fillColor("#64748b").font("Helvetica").fontSize(7.5);
      doc.text(label.toUpperCase(), x, y);
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(8.5);
      doc.text(value || "—", x + 85, y, { width: usableW / 2 - 100 });
    };

    renderMetaItem(col1X, infoY + 8, "Student Name:", student?.name || "Student");
    renderMetaItem(col1X, infoY + 24, "GR Number:", student?.grNumber || "N/A");
    renderMetaItem(col1X, infoY + 40, "Class / Grade:", `${classObj?.name || "Class"} (${classObj?.grade || ""}-${classObj?.section || "A"})`);

    renderMetaItem(col2X, infoY + 8, "Father / Guardian:", student?.parentName || student?.guardianName || "Parent / Guardian");
    renderMetaItem(col2X, infoY + 24, "Exam Term:", exam?.examType || "Annual");
    renderMetaItem(col2X, infoY + 40, "Date of Issue:", formatDate(new Date()));

    // ── Academic Results Table ──
    const tableY = infoY + 70;
    doc.rect(MARGIN + 12, tableY, usableW - 24, 20).fill("#0f766e");

    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(7.5);
    doc.text("SR", MARGIN + 18, tableY + 6, { width: 25 });
    doc.text("SUBJECT / مضمون", MARGIN + 48, tableY + 6, { width: 200 });
    doc.text("MAX", MARGIN + 260, tableY + 6, { width: 45, align: "center" });
    doc.text("OBTAINED", MARGIN + 310, tableY + 6, { width: 60, align: "center" });
    doc.text("%", MARGIN + 375, tableY + 6, { width: 40, align: "center" });
    doc.text("GRADE", MARGIN + 420, tableY + 6, { width: 45, align: "center" });
    doc.text("REMARKS", MARGIN + 470, tableY + 6, { width: usableW - 485, align: "center" });

    let curY = tableY + 20;
    let grandMax = 0;
    let grandObtained = 0;

    const rows = results.length > 0 ? results : [
      { subject: "English", maxMarks: 100, marksObtained: 85, grade: "A" },
      { subject: "Urdu", maxMarks: 100, marksObtained: 78, grade: "B" },
      { subject: "Mathematics", maxMarks: 100, marksObtained: 92, grade: "A+" },
      { subject: "General Science", maxMarks: 100, marksObtained: 88, grade: "A" },
      { subject: "Islamiyat", maxMarks: 100, marksObtained: 95, grade: "A+" },
      { subject: "Pakistan Studies", maxMarks: 100, marksObtained: 81, grade: "A" },
    ];

    rows.forEach((r, idx) => {
      const max = Number(r.maxMarks) || 100;
      const obt = Number(r.marksObtained) || 0;
      const pct = max > 0 ? Math.round((obt / max) * 100) : 0;
      const gr = r.grade || (pct >= 90 ? "A+" : pct >= 80 ? "A" : pct >= 70 ? "B" : pct >= 60 ? "C" : pct >= 50 ? "D" : "F");
      const bilingual = getBilingualSubject(r.subject);

      grandMax += max;
      grandObtained += obt;

      const rowBg = idx % 2 === 0 ? "#f8fafc" : "#ffffff";
      doc.rect(MARGIN + 12, curY, usableW - 24, 18).fill(rowBg);

      doc.fillColor("#334155").font("Helvetica").fontSize(7.5);
      doc.text(String(idx + 1), MARGIN + 18, curY + 5, { width: 25 });
      doc.font("Helvetica-Bold").text(bilingual.combined, MARGIN + 48, curY + 5, { width: 200 });

      doc.font("Helvetica");
      doc.text(String(max), MARGIN + 260, curY + 5, { width: 45, align: "center" });
      doc.font("Helvetica-Bold").fillColor("#0f172a");
      doc.text(String(obt), MARGIN + 310, curY + 5, { width: 60, align: "center" });
      doc.font("Helvetica");
      doc.text(`${pct}%`, MARGIN + 375, curY + 5, { width: 40, align: "center" });
      doc.font("Helvetica-Bold").fillColor(gr === "A+" || gr === "A" ? "#0f766e" : gr === "F" ? "#be123c" : "#0f172a");
      doc.text(gr, MARGIN + 420, curY + 5, { width: 45, align: "center" });

      doc.fillColor("#475569").font("Helvetica").fontSize(7);
      doc.text(r.remarks || (pct >= 80 ? "Excellent" : pct >= 60 ? "Good" : "Needs Effort"), MARGIN + 470, curY + 5, {
        width: usableW - 485,
        align: "center",
      });

      curY += 18;
    });

    // ── Table Total Row ──
    const overallPct = grandMax > 0 ? Number(((grandObtained / grandMax) * 100).toFixed(1)) : 0;
    const overallGrade = overallPct >= 90 ? "A+" : overallPct >= 80 ? "A" : overallPct >= 70 ? "B" : overallPct >= 60 ? "C" : overallPct >= 50 ? "D" : "F";
    const evalData = getGradeEvaluation(overallGrade);

    doc.rect(MARGIN + 12, curY, usableW - 24, 22).fillAndStroke("#f1f5f9", "#cbd5e1");
    doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(8.5);
    doc.text("GRAND TOTAL / کل نمبرات", MARGIN + 25, curY + 6);
    doc.text(`${grandObtained} / ${grandMax}`, MARGIN + 290, curY + 6, { width: 80, align: "center" });
    doc.text(`${overallPct}%`, MARGIN + 375, curY + 6, { width: 40, align: "center" });
    doc.fillColor("#0f766e").fontSize(10);
    doc.text(overallGrade, MARGIN + 420, curY + 5, { width: 45, align: "center" });

    // ── Performance Badges & Rank Box ──
    const rankY = curY + 30;
    doc.rect(MARGIN + 12, rankY, usableW - 24, 40).fillAndStroke("#ecfdf5", "#a7f3d0");

    doc.fillColor("#065f46").font("Helvetica-Bold").fontSize(8);
    doc.text(`CLASS RANK: POSITION ${rank} OF ${totalStudents || 30}`, MARGIN + 24, rankY + 8);
    doc.text(`PERCENTAGE: ${overallPct}%`, MARGIN + 200, rankY + 8);
    doc.text(`OVERALL GRADE: ${overallGrade}`, MARGIN + 360, rankY + 8);

    doc.font("Helvetica").fontSize(7.5).fillColor("#047857");
    doc.text(`Status: ${overallGrade !== "F" ? "PROMOTED TO NEXT GRADE / کامیاب" : "REPEATER / دوبارہ امتحان"}`, MARGIN + 24, rankY + 24);

    // ── Teacher Urdu Evaluation & Assessment ──
    const evalY = rankY + 48;
    doc.rect(MARGIN + 12, evalY, usableW - 24, 52).fillAndStroke("#f8fafc", "#e2e8f0");

    doc.fillColor("#0f766e").font("Helvetica-Bold").fontSize(8);
    doc.text("TEACHER'S ASSESSMENT & EVALUATION / استاد کی رائے", MARGIN + 20, evalY + 6);

    doc.fillColor("#1e293b").font("Helvetica-Bold").fontSize(8);
    doc.text(`• اردو تبصرہ (Urdu Remarks):`, MARGIN + 20, evalY + 20);
    doc.font("Helvetica").fontSize(8).fillColor("#334155");
    doc.text(evalData.ur, MARGIN + 145, evalY + 20, { width: usableW - 175 });

    doc.fillColor("#1e293b").font("Helvetica-Bold").fontSize(8);
    doc.text(`• English Evaluation:`, MARGIN + 20, evalY + 35);
    doc.font("Helvetica").fontSize(8).fillColor("#334155");
    doc.text(evalData.en, MARGIN + 145, evalY + 35, { width: usableW - 175 });

    // ── Grading Key Reference ──
    const keyY = evalY + 58;
    doc.rect(MARGIN + 12, keyY, usableW - 24, 20).fill("#f1f5f9");
    doc.fillColor("#475569").font("Helvetica").fontSize(6.5);
    doc.text(
      "GRADING SCALE:  A+ (90-100% Outstanding)  |  A (80-89% Excellent)  |  B (70-79% Good)  |  C (60-69% Satisfactory)  |  D (50-59% Pass)  |  F (<50% Fail)",
      MARGIN + 16,
      keyY + 6,
      { width: usableW - 32, align: "center" }
    );

    // ── Signatures & Stamp Blocks ──
    const sigY = PAGE_H - MARGIN - 40;
    const sigColW = (usableW - 40) / 3;

    [
      { title: "Class Teacher's Signature", x: MARGIN + 20 },
      { title: "Controller of Examinations", x: MARGIN + 20 + sigColW + 10 },
      { title: "Principal / Headmaster Stamp", x: MARGIN + 20 + (sigColW + 10) * 2 },
    ].forEach((sig) => {
      doc.moveTo(sig.x, sigY).lineTo(sig.x + sigColW - 15, sigY).strokeColor("#94a3b8").stroke();
      doc.fillColor("#475569").font("Helvetica").fontSize(7);
      doc.text(sig.title, sig.x, sigY + 5, { width: sigColW - 15, align: "center" });
    });

    doc.end();
  });
};

module.exports = { generateReportCardPdf };
