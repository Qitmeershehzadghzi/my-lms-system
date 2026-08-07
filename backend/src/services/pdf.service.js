const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");

/**
 * PDF SERVICE — renders a printable ID card (CR80-style 85.6×54 mm) from the
 * backend-generated card JSON (see buildIdCardData in user.service.js).
 *
 * The QR code image is rendered from the user's unique qrCode string, so the
 * printed card is scannable at attendance gates.
 */

// Card size (ID-1 / CR80): 85.6 × 54 mm at 72dpi ≈ 242.6 × 153 pt.
const CARD_W = 242.6;
const CARD_H = 153.6;

const initialsOf = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("") || "?";

/**
 * Generates an ID-card PDF buffer for the given card data.
 *
 * @param {object} card - output of buildIdCardData(user, school, campus)
 * @returns {Promise<Buffer>}
 */
const generateIdCardPdf = async (card) => {
  const qrValue = card.qrCode || card.cardId || card.grNumber || "id";
  const qrBuffer = await QRCode.toBuffer(qrValue, { width: 300, margin: 1, errorCorrectionLevel: "M" });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: [CARD_W, CARD_H], margin: 0 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const schoolName = card.school?.name || "School";
    const code = card.school?.code || "";

    // ── Header band ─────────────────────────────────────────────────────────
    doc.rect(0, 0, CARD_W, 34).fill("#0f766e");
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(11);
    doc.text(schoolName, 8, 8, { width: CARD_W - 16, align: "center" });
    doc.font("Helvetica").fontSize(7.5);
    doc.text(`${card.role.toUpperCase()} IDENTITY CARD${code ? `  •  ${code}` : ""}`, 8, 22, {
      width: CARD_W - 16,
      align: "center",
    });

    // ── Photo / initials ────────────────────────────────────────────────────
    doc.roundedRect(8, 42, 42, 48, 3).stroke("#0f766e");
    doc.fillColor("#0f766e").font("Helvetica-Bold").fontSize(16);
    doc.text(initialsOf(card.name), 8, 52, { width: 42, align: "center" });

    // ── Details ─────────────────────────────────────────────────────────────
    const label = (y, l, v) => {
      doc.fillColor("#64748b").font("Helvetica").fontSize(6);
      doc.text(l.toUpperCase(), 58, y, { width: CARD_W - 66 });
      doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(8.5);
      doc.text(v || "—", 58, y + 7, { width: CARD_W - 66 });
    };

    label(44, "Name", card.name);
    label(68, "GR Number", card.grNumber || card.cardId);
    label(92, "Campus", card.campus ? `${card.campus.name} (Campus ${card.campus.campusNo})` : "—");

    const roleLine =
      card.role === "student"
        ? card.classId
          ? "Student"
          : "Student"
        : card.designation || (card.subject ? card.subject : card.role);

    // ── QR code ─────────────────────────────────────────────────────────────
    doc.image(qrBuffer, CARD_W - 52, 42, { width: 44, height: 44 });

    // ── Footer strip ────────────────────────────────────────────────────────
    doc.rect(0, CARD_H - 14, CARD_W, 14).fill("#0f766e");
    doc.fillColor("#ffffff").font("Helvetica").fontSize(6);
    doc.text(roleLine, 8, CARD_H - 11, { width: CARD_W - 16, align: "center" });

    doc.end();
  });
};

module.exports = { generateIdCardPdf };
