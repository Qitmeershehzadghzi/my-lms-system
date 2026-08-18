const PDFDocument = require("pdfkit");

/**
 * CHALLAN PDF SERVICE — Renders standard Pakistani 3-Part Bank Fee Challans (A4 Landscape).
 * Generates [ Bank Copy | School Copy | Student Copy ] on a single printable sheet.
 */

// A4 landscape dimensions (points at 72dpi): 841.89 × 595.28 pt
const PAGE_W = 841.89;
const PAGE_H = 595.28;
const MARGIN = 15;
const COPIES = ["BANK COPY", "SCHOOL COPY", "STUDENT COPY"];

const formatDate = (d) => {
  if (!d) return "—";
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? "—" : dt.toISOString().split("T")[0];
};

/**
 * Generates a 3-part Fee Challan PDF buffer.
 * @param {object} challan - populated FeeChallan document
 * @param {object} school - School document
 * @param {object} campus - Campus document
 * @param {object} student - User (student) document
 * @param {object} classObj - Class document
 * @returns {Promise<Buffer>}
 */
const generate3PartChallanPdf = (challan, school, campus, student, classObj) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [PAGE_W, PAGE_H], margin: MARGIN });
    const chunks = [];

    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const usableW = PAGE_W - MARGIN * 2;
    const colW = (usableW - 20) / 3; // 3 columns with 10pt gap

    COPIES.forEach((copyTitle, idx) => {
      const startX = MARGIN + idx * (colW + 10);
      const startY = MARGIN;
      const colH = PAGE_H - MARGIN * 2;

      // Outer border for each copy
      doc.rect(startX, startY, colW, colH).lineWidth(0.8).strokeColor("#cbd5e1").stroke();

      // Top copy badge
      doc.rect(startX, startY, colW, 18).fill("#0f766e");
      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(8.5);
      doc.text(copyTitle, startX, startY + 4, { width: colW, align: "center" });

      // School header
      const schoolName = school?.name || "Digitalize School System";
      const campusName = campus ? `${campus.name} (Campus ${campus.campusNo || 1})` : "Main Campus";
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(10);
      doc.text(schoolName, startX + 6, startY + 23, { width: colW - 12, align: "center" });

      doc.fillColor("#475569").font("Helvetica").fontSize(6.5);
      doc.text(campusName, startX + 6, startY + 36, { width: colW - 12, align: "center" });
      if (school?.city) {
        doc.text(school.city, startX + 6, startY + 45, { width: colW - 12, align: "center" });
      }

      // Challan Meta Box
      const metaY = startY + 56;
      const hasConsumer = Boolean(challan.consumerNumber);
      doc.rect(startX + 6, metaY, colW - 12, hasConsumer ? 46 : 36).fillAndStroke("#f8fafc", "#e2e8f0");
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(7);
      doc.text(`Challan #: ${challan.challanNo}`, startX + 10, metaY + 4);
      doc.text(`Billing Month: ${challan.month}`, startX + 10, metaY + 14);
      doc.font("Helvetica").fontSize(6.5).fillColor("#475569");
      doc.text(`Issue Date: ${formatDate(challan.issueDate)}`, startX + 10, metaY + 24);
      doc.fillColor("#b91c1c").font("Helvetica-Bold");
      doc.text(`Due Date: ${formatDate(challan.dueDate)}`, startX + colW / 2, metaY + 24);

      // Module 4 — Consumer number for automated bank bill payment (1LINK/1BILL)
      if (hasConsumer) {
        doc.fillColor("#0f766e").font("Helvetica-Bold").fontSize(6.5);
        doc.text(`Consumer No: ${challan.consumerNumber}`, startX + 10, metaY + 36, { width: colW - 12 });
      }

      // Student info
      const sY = metaY + (hasConsumer ? 52 : 42);
      const sName = student?.name || "Student";
      const sGR = student?.grNumber || "N/A";
      const sClass = classObj ? `${classObj.name} (${classObj.grade}-${classObj.section || "A"})` : "Class";

      doc.fillColor("#334155").font("Helvetica-Bold").fontSize(7);
      doc.text(`Student:`, startX + 8, sY);
      doc.font("Helvetica").text(sName, startX + 50, sY, { width: colW - 60 });

      doc.font("Helvetica-Bold").text(`GR No:`, startX + 8, sY + 11);
      doc.font("Helvetica").text(sGR, startX + 50, sY + 11);

      doc.font("Helvetica-Bold").text(`Class:`, startX + 8, sY + 22);
      doc.font("Helvetica").text(sClass, startX + 50, sY + 22);

      // Fee Breakdown Table Header
      const tableY = sY + 36;
      doc.rect(startX + 6, tableY, colW - 12, 14).fill("#0f766e");
      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(7);
      doc.text("Fee Head / Description", startX + 10, tableY + 3.5, { width: colW - 70 });
      doc.text("Amount (PKR)", startX + colW - 65, tableY + 3.5, { width: 55, align: "right" });

      let currentY = tableY + 16;
      const heads = Array.isArray(challan.feeHeads) && challan.feeHeads.length > 0
        ? challan.feeHeads
        : [{ title: "Monthly Tuition Fee", amount: challan.currentFeeAmount || challan.payableWithinDueDate }];

      heads.forEach((h, hIdx) => {
        const rowBg = hIdx % 2 === 0 ? "#f8fafc" : "#ffffff";
        doc.rect(startX + 6, currentY, colW - 12, 12).fill(rowBg);
        doc.fillColor("#1e293b").font("Helvetica").fontSize(6.5);
        doc.text(h.title, startX + 10, currentY + 2.5, { width: colW - 70 });
        doc.font("Helvetica-Bold");
        doc.text(Number(h.amount).toLocaleString(), startX + colW - 65, currentY + 2.5, { width: 55, align: "right" });
        currentY += 12;
      });

      // Arrears Row
      if (challan.arrears > 0) {
        doc.rect(startX + 6, currentY, colW - 12, 12).fill("#fff1f2");
        doc.fillColor("#be123c").font("Helvetica-Bold").fontSize(6.5);
        doc.text("Previous Arrears / Dues", startX + 10, currentY + 2.5);
        doc.text(Number(challan.arrears).toLocaleString(), startX + colW - 65, currentY + 2.5, { width: 55, align: "right" });
        currentY += 12;
      }

      // Module 3 — Concession / discount row (original fee, discount, reason)
      const concession = challan.concession || {};
      if ((concession.discountAmount || 0) > 0) {
        doc.rect(startX + 6, currentY, colW - 12, 12).fill("#ecfdf5");
        doc.fillColor("#047857").font("Helvetica-Bold").fontSize(6.5);
        doc.text(`Concession: ${concession.discountReason || "Discount"}`, startX + 10, currentY + 2.5, { width: colW - 70 });
        doc.text(`- ${Number(concession.discountAmount).toLocaleString()}`, startX + colW - 65, currentY + 2.5, { width: 55, align: "right" });
        currentY += 12;
      }

      // Divider line
      doc.moveTo(startX + 6, currentY + 2).lineTo(startX + colW - 6, currentY + 2).strokeColor("#94a3b8").stroke();
      currentY += 6;

      // Summary totals box
      doc.rect(startX + 6, currentY, colW - 12, 38).fillAndStroke("#f1f5f9", "#cbd5e1");
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(7.5);
      doc.text("Payable within Due Date:", startX + 10, currentY + 4);
      doc.fillColor("#0f766e").fontSize(8.5);
      doc.text(`PKR ${Number(challan.payableWithinDueDate).toLocaleString()}`, startX + colW - 90, currentY + 3.5, { width: 80, align: "right" });

      doc.fillColor("#64748b").font("Helvetica").fontSize(6.5);
      doc.text(`Late Surcharge: PKR ${Number(challan.lateFee || 0).toLocaleString()}`, startX + 10, currentY + 16);

      doc.fillColor("#b91c1c").font("Helvetica-Bold").fontSize(7.5);
      doc.text("Payable after Due Date:", startX + 10, currentY + 26);
      doc.text(`PKR ${Number(challan.payableAfterDueDate).toLocaleString()}`, startX + colW - 90, currentY + 25.5, { width: 80, align: "right" });

      // Bank Instructions
      const instY = currentY + 44;
      doc.fillColor("#475569").font("Helvetica-Bold").fontSize(6);
      doc.text("Payment Instructions:", startX + 8, instY);
      doc.font("Helvetica").fontSize(5.5);
      doc.text("• Deposit cash/online at designated bank branches or school accounts desk.", startX + 8, instY + 8);
      doc.text("• Late fee surcharge will strictly apply after due date.", startX + 8, instY + 15);
      doc.text("• Non-refundable / Non-transferable once submitted.", startX + 8, instY + 22);

      // Signature Blocks at Bottom
      const sigY = colH - 24;
      doc.moveTo(startX + 12, sigY).lineTo(startX + 75, sigY).strokeColor("#94a3b8").stroke();
      doc.moveTo(startX + colW - 75, sigY).lineTo(startX + colW - 12, sigY).strokeColor("#94a3b8").stroke();

      doc.fillColor("#64748b").font("Helvetica").fontSize(5.5);
      doc.text("Bank Cashier / Stamp", startX + 10, sigY + 3);
      doc.text("Authorized Signatory", startX + colW - 75, sigY + 3);
    });

    doc.end();
  });
};

module.exports = { generate3PartChallanPdf };
