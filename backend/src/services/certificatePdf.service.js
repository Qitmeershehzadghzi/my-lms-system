const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");
const env = require("../config/env");

/**
 * CERTIFICATE PDF SERVICE — renders a professional A4 (portrait) Pakistani
 * School Leaving / Character Certificate with a QR code pointing at the
 * public verification URL. Pure function of stored certificate data — the PDF
 * can be re-generated on demand from the database (no file storage needed).
 */

const PAGE_W = 595.28; // A4 portrait
const PAGE_H = 841.89;

const fmtDate = (d) => {
  if (!d) return "—";
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? "—" : dt.toISOString().split("T")[0];
};

/**
 * @param {object} opts
 * @param {object} opts.certificate  LeavingCertificate document
 * @param {object} opts.school       School document
 * @param {object} opts.campus       Campus document
 * @param {object} opts.student      User (student) document
 * @param {string} [opts.verifyUrl]  Public verification URL encoded in the QR
 * @returns {Promise<Buffer>}
 */
const generateCertificatePdf = ({ certificate, school, campus, student, verifyUrl }) => {
  return new Promise(async (resolve, reject) => {
    const doc = new PDFDocument({ size: [PAGE_W, PAGE_H], margin: 40 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    try {
      const isLeaving = certificate.certificateType === "leaving";
      const title = isLeaving ? "SCHOOL LEAVING CERTIFICATE" : "CHARACTER CERTIFICATE";
      const schoolName = school?.name || "Digitalize School System";
      const campusName = campus ? `${campus.name} (Campus ${campus.campusNo || 1})` : "";

      // Decorative double border
      doc.rect(25, 25, PAGE_W - 50, PAGE_H - 50).lineWidth(2).strokeColor("#0f766e").stroke();
      doc.rect(30, 30, PAGE_W - 60, PAGE_H - 60).lineWidth(0.6).strokeColor("#94a3b8").stroke();

      // School header
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(20).text(schoolName, 40, 55, { align: "center", width: PAGE_W - 80 });
      if (campusName) doc.fillColor("#475569").font("Helvetica").fontSize(10).text(campusName, 40, 80, { align: "center", width: PAGE_W - 80 });
      if (school?.city) doc.fillColor("#64748b").font("Helvetica").fontSize(9).text(school.city, 40, 95, { align: "center", width: PAGE_W - 80 });

      // Title band
      doc.rect(40, 118, PAGE_W - 80, 26).fill("#0f766e");
      doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(13).text(title, 40, 124, { align: "center", width: PAGE_W - 80 });

      // Certificate metadata
      doc.fillColor("#475569").font("Helvetica").fontSize(9);
      doc.text(`Certificate No: ${certificate.certificateNumber}`, 55, 158);
      doc.text(`Issue Date: ${fmtDate(certificate.createdAt)}`, 55, 172);
      doc.fillColor("#334155").font("Helvetica").fontSize(9.5);
      doc.text(
        `This is to certify that ${student?.name || "________________"}, son/daughter of ${""}, was a bonafide student of this institution.`,
        55,
        200,
        { width: PAGE_W - 110, align: "left" }
      );

      // Details table
      const rows = [
        ["Admission / GR No.", student?.grNumber || certificate.admissionNumber || "—"],
        ["Class", certificate.className || (student?.classId ? String(student.classId) : "—")],
        ["Date of Admission", fmtDate(certificate.admissionDate || student?.admissionDate)],
        ["Date of Leaving", fmtDate(certificate.leavingDate)],
        ["Reason for Leaving", certificate.reasonForLeaving || "—"],
        ["Conduct / Character", certificate.conduct || "Good"],
      ];

      let y = 250;
      doc.font("Helvetica-Bold").fontSize(10).fillColor("#0f172a").text("STUDENT DETAILS", 55, y);
      y += 22;
      rows.forEach(([label, value]) => {
        doc.rect(55, y, 130, 20).fill("#f8fafc").strokeColor("#e2e8f0").stroke();
        doc.fillColor("#334155").font("Helvetica-Bold").fontSize(8.5).text(label, 60, y + 6);
        doc.rect(185, y, PAGE_W - 240, 20).fill("#ffffff").strokeColor("#e2e8f0").stroke();
        doc.fillColor("#0f172a").font("Helvetica").fontSize(8.5).text(String(value), 192, y + 6, { width: PAGE_W - 240 });
        y += 20;
      });

      // Security hash
      doc.fillColor("#94a3b8").font("Helvetica").fontSize(7);
      doc.text(`Security Hash: ${certificate.certificateHash}`, 55, PAGE_H - 150, { width: PAGE_W - 160 });

      // Signature block
      const sigY = PAGE_H - 110;
      doc.moveTo(350, sigY).lineTo(500, sigY).strokeColor("#334155").stroke();
      doc.fillColor("#334155").font("Helvetica-Bold").fontSize(9).text("Principal / Authorized Signatory", 350, sigY + 6, { width: 150, align: "center" });

      // QR code → public verification URL
      const url = verifyUrl || `${env.publicAppUrl}/verify/certificate/${certificate.certificateHash}`;
      const dataUrl = await QRCode.toDataURL(url, { width: 120, margin: 1 });
      const base64 = dataUrl.split(",")[1];
      doc.image(Buffer.from(base64, "base64"), 55, PAGE_H - 140, { width: 72, height: 72 });
      doc.fillColor("#475569").font("Helvetica-Bold").fontSize(7).text("Scan to verify", 55, PAGE_H - 62, { width: 72, align: "center" });
      doc.fillColor("#94a3b8").font("Helvetica").fontSize(6).text("Digital Verification · Genuine Certificate", 130, PAGE_H - 96, { width: 200 });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};

module.exports = { generateCertificatePdf };
