const multer = require("multer");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const { success } = require("../utils/apiResponse");
const { uploadBuffer } = require("../services/cloudinary.service");

/**
 * POST /api/upload — upload an image (photo, logo) to Cloudinary.
 * multipart/form-data, field name: "file", optional field: "folder".
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const ok = /^image\/(jpeg|png|webp|gif|svg\+xml)$/.test(file.mimetype);
    cb(ok ? null : new ApiError(400, "Only image files (jpeg, png, webp, gif, svg) are allowed"), ok);
  },
});

const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "No file uploaded — use field name \"file\"");
  const folder = req.body.folder || "school-management";
  const result = await uploadBuffer(req.file.buffer, { folder });
  return success(res, result, "File uploaded");
});

module.exports = { uploadImage, upload };
