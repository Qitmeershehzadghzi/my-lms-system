const { buildIdCardData } = require("../services/user.service");
const { generateIdCardPdf } = require("../services/pdf.service");
const { uploadBuffer } = require("../services/cloudinary.service");
const User = require("../models/User.model");
const School = require("../models/School");
const Campus = require("../models/Campus");
const ApiError = require("../utils/apiError");
const env = require("../config/env");

/**
 * Resolves a user + their school/campus and enforces the card-view rules:
 * - superadmin: any user
 * - anyone else: same school; students/parents may only see their own card
 * @returns {Promise<{ user, school, campus }>}
 */
const loadCardContext = async (req, userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "User not found");

  if (req.user.role !== "superadmin" && req.user.id !== user.id) {
    // Strict tenant check: the viewer MUST have a school and it MUST match the
    // card owner's school. Previously a school-less admin (schoolId: null)
    // slipped through the falsy-guard and could read ANY user's ID card.
    if (
      !req.user.schoolId ||
      !user.schoolId ||
      user.schoolId.toString() !== req.user.schoolId.toString()
    ) {
      throw new ApiError(403, "Not authorized to view this ID card");
    }
    if (req.user.role === "student" || req.user.role === "parent") {
      throw new ApiError(403, "Not authorized to view this ID card");
    }
  }

  const [school, campus] = await Promise.all([
    user.schoolId ? School.findById(user.schoolId) : null,
    user.campusId ? Campus.findById(user.campusId) : null,
  ]);
  return { user, school, campus };
};

/**
 * GET /api/idcards/:userId — ID-card JSON.
 */
const getIdCard = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.user.id;
    const { user, school, campus } = await loadCardContext(req, userId);
    const cardData = buildIdCardData(user, school, campus);
    res.json({ success: true, data: cardData });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/idcards/:userId/pdf — downloadable PDF ID card.
 *
 * Default: streams the PDF for download.
 * ?upload=true: uploads the PDF to Cloudinary and returns JSON { pdfUrl }.
 */
const getIdCardPdf = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.user.id;
    const { user, school, campus } = await loadCardContext(req, userId);
    const card = buildIdCardData(user, school, campus);

    const pdfBuffer = await generateIdCardPdf(card);
    const filename = `${card.grNumber || user._id.toString()}.pdf`;

    if (req.query.upload === "true") {
      const result = await uploadBuffer(pdfBuffer, {
        folder: "id-cards",
        publicId: filename.replace(/\.pdf$/, ""),
        resourceType: "raw",
      });
      return res.json({ success: true, data: { pdfUrl: result.url, filename }, message: "PDF uploaded" });
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

module.exports = { getIdCard, getIdCardPdf };
