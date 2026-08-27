const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

/**
 * CHALLAN PDF SERVICE — Renders standard Pakistani 3-Part Bank Fee Challans (A4 Landscape).
 * Generates [ Bank Copy | School Copy | Student Copy ] on a single printable sheet.
 */

// A4 landscape dimensions (points at 72dpi): 841.89 × 595.28 pt
const PAGE_W = 841.89;
const PAGE_H = 595.28;
const MARGIN = 14;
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

    const logoPath = path.join(__dirname, "../assets/logo.png");
    const hasLogoFile = fs.existsSync(logoPath);

    const usableW = PAGE_W - MARGIN * 2;
    const colW = (usableW - 16) / 3; // 3 columns with 8pt gap
    const bank = school?.bankDetails || {};

    COPIES.forEach((copyTitle, idx) => {
      const startX = MARGIN + idx * (colW + 8);
      const startY = MARGIN;
      const colH = PAGE_H - MARGIN * 2;

      // Outer border for each copy
      doc.roundedRect(startX, startY, colW, colH, 3).lineWidth(0.8).strokeColor("#cbd5e1").stroke();

      // Top copy badge
      doc.rect(startX, startY, colW, 17).fill("#0f766e");
      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(8);
      doc.text(copyTitle, startX, startY + 4, { width: colW, align: "center" });

      // School header with Logo
      let headerY = startY + 22;
      if (hasLogoFile) {
        try {
          doc.image(logoPath, startX + (colW / 2) - 12, headerY, { width: 24, height: 24 });
          headerY += 27;
        } catch (e) {
          headerY += 4;
        }
      }

      const schoolName = school?.name || "Digitalize School System";
      const campusName = campus ? `${campus.name} (Campus ${campus.campusNo || 1})` : "Main Campus";
      
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(9.5);
      doc.text(schoolName, startX + 4, headerY, { width: colW - 8, align: "center" });

      doc.fillColor("#475569").font("Helvetica").fontSize(6.5);
      doc.text(campusName, startX + 4, headerY + 11, { width: colW - 8, align: "center" });

      // Bank Account Details Box (Where to deposit)
      const bankY = headerY + 23;
      const bankName = bank.bankName || "EasyPaisa / Bank Transfer";
      const accountTitle = bank.accountTitle || "School Account";
      const accountNo = bank.iban || bank.accountNumber || bank.raastId || "03053158512";

      doc.rect(startX + 5, bankY, colW - 10, 22).fillAndStroke("#f0fdf4", "#bbf7d0");
      doc.fillColor("#166534").font("Helvetica-Bold").fontSize(6.5);
      doc.text(`Bank / Wallet: ${bankName}`, startX + 8, bankY + 3);
      doc.text(`Title: ${accountTitle}`, startX + 8, bankY + 11, { width: colW - 16 });
      doc.fillColor("#15803d");
      doc.text(`A/C / IBAN / Raast: ${accountNo}`, startX + colW - 125, bankY + 3, { width: 118, align: "right" });

      // Challan Meta Box
      const metaY = bankY + 26;
      doc.rect(startX + 5, metaY, colW - 10, 32).fillAndStroke("#f8fafc", "#e2e8f0");
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(7);
      doc.text(`Challan #: ${challan.challanNo}`, startX + 8, metaY + 4);
      doc.text(`Billing Month: ${challan.month}`, startX + 8, metaY + 13);
      doc.font("Helvetica").fontSize(6.5).fillColor("#475569");
      doc.text(`Issue Date: ${formatDate(challan.issueDate)}`, startX + 8, metaY + 22);
      doc.fillColor("#b91c1c").font("Helvetica-Bold");
      doc.text(`Due Date: ${formatDate(challan.dueDate)}`, startX + colW / 2, metaY + 22);

      // Student info Box
      const sY = metaY + 36;
      const sName = student?.name || "Student";
      const sGR = student?.grNumber || "N/A";
      const sClass = classObj ? `${classObj.name} (${classObj.grade}-${classObj.section || "A"})` : "Class 10";

      doc.fillColor("#334155").font("Helvetica-Bold").fontSize(6.5);
      doc.text(`Student:`, startX + 7, sY);
      doc.font("Helvetica").text(sName, startX + 45, sY, { width: colW - 55 });

      doc.font("Helvetica-Bold").text(`GR No:`, startX + 7, sY + 10);
      doc.font("Helvetica").text(sGR, startX + 45, sY + 10);

      doc.font("Helvetica-Bold").text(`Class:`, startX + 7, sY + 19);
      doc.font("Helvetica").text(sClass, startX + 45, sY + 19);

      // Fee Breakdown Table Header
      const tableY = sY + 31;
      doc.rect(startX + 5, tableY, colW - 10, 13).fill("#0f766e");
      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(6.5);
      doc.text("Fee Head / Description", startX + 8, tableY + 3.5, { width: colW - 65 });
      doc.text("Amount (PKR)", startX + colW - 60, tableY + 3.5, { width: 52, align: "right" });

      let currentY = tableY + 14;
      const heads = Array.isArray(challan.feeHeads) && challan.feeHeads.length > 0
        ? challan.feeHeads
        : [{ title: "Monthly Tuition Fee", amount: challan.currentFeeAmount || challan.payableWithinDueDate }];

      heads.forEach((h, hIdx) => {
        const rowBg = hIdx % 2 === 0 ? "#f8fafc" : "#ffffff";
        doc.rect(startX + 5, currentY, colW - 10, 11).fill(rowBg);
        doc.fillColor("#1e293b").font("Helvetica").fontSize(6.5);
        doc.text(h.title, startX + 8, currentY + 2, { width: colW - 65 });
        doc.font("Helvetica-Bold");
        doc.text(Number(h.amount).toLocaleString(), startX + colW - 60, currentY + 2, { width: 52, align: "right" });
        currentY += 11;
      });

      // Arrears Row
      if (challan.arrears > 0) {
        doc.rect(startX + 5, currentY, colW - 10, 11).fill("#fff1f2");
        doc.fillColor("#be123c").font("Helvetica-Bold").fontSize(6.5);
        doc.text("Previous Arrears / Dues", startX + 8, currentY + 2);
        doc.text(Number(challan.arrears).toLocaleString(), startX + colW - 60, currentY + 2, { width: 52, align: "right" });
        currentY += 11;
      }

      // Concession / discount row
      const concession = challan.concession || {};
      if ((concession.discountAmount || 0) > 0) {
        doc.rect(startX + 5, currentY, colW - 10, 11).fill("#ecfdf5");
        doc.fillColor("#047857").font("Helvetica-Bold").fontSize(6.5);
        doc.text(`Concession: ${concession.discountReason || "Discount"}`, startX + 8, currentY + 2, { width: colW - 65 });
        doc.text(`- ${Number(concession.discountAmount).toLocaleString()}`, startX + colW - 60, currentY + 2, { width: 52, align: "right" });
        currentY += 11;
      }

      // Summary totals box
      currentY += 3;
      doc.rect(startX + 5, currentY, colW - 10, 36).fillAndStroke("#f1f5f9", "#cbd5e1");
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(7);
      doc.text("Payable within Due Date:", startX + 8, currentY + 4);
      doc.fillColor("#0f766e").fontSize(8);
      doc.text(`PKR ${Number(challan.payableWithinDueDate).toLocaleString()}`, startX + colW - 85, currentY + 3.5, { width: 78, align: "right" });

      doc.fillColor("#64748b").font("Helvetica").fontSize(6);
      doc.text(`Late Surcharge: PKR ${Number(challan.lateFee || 0).toLocaleString()}`, startX + 8, currentY + 15);

      doc.fillColor("#b91c1c").font("Helvetica-Bold").fontSize(7);
      doc.text("Payable after Due Date:", startX + 8, currentY + 24);
      doc.text(`PKR ${Number(challan.payableAfterDueDate).toLocaleString()}`, startX + colW - 85, currentY + 23.5, { width: 78, align: "right" });

      // Instructions
      const instY = currentY + 40;
      doc.fillColor("#475569").font("Helvetica-Bold").fontSize(5.5);
      doc.text("Payment Instructions:", startX + 7, instY);
      doc.font("Helvetica").fontSize(5);
      if (bank.instructions) {
        doc.text(`• ${bank.instructions}`, startX + 7, instY + 7, { width: colW - 14 });
      }
      doc.text("• Deposit via Raast / Bank App or School Desk.", startX + 7, instY + (bank.instructions ? 14 : 7));
      doc.text("• Late fee surcharge applies strictly after due date.", startX + 7, instY + (bank.instructions ? 20 : 13));

      // Signatures
      const sigY = colH - 20;
      doc.moveTo(startX + 10, sigY).lineTo(startX + 65, sigY).strokeColor("#94a3b8").stroke();
      doc.moveTo(startX + colW - 65, sigY).lineTo(startX + colW - 10, sigY).strokeColor("#94a3b8").stroke();

      doc.fillColor("#64748b").font("Helvetica").fontSize(5);
      doc.text("Bank / Cashier Stamp", startX + 8, sigY + 2);
      doc.text("Authorized Signatory", startX + colW - 65, sigY + 2);
    });

    doc.end();
  });
};

module.exports = { generate3PartChallanPdf };
