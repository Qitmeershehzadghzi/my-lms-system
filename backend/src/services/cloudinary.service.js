const cloudinary = require("cloudinary").v2;
const env = require("../config/env");
const ApiError = require("../utils/apiError");

/**
 * CLOUDINARY SERVICE — hosts ID-card PDFs, photos and school logos.
 *
 * Config (from .env):
 *   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
 *
 * When Cloudinary is not configured, uploads throw a clear 503 so the API
 * never silently loses data.
 */

cloudinary.config({
  cloud_name: env.cloudinaryCloudName,
  api_key: env.cloudinaryApiKey,
  api_secret: env.cloudinaryApiSecret,
  secure: true,
});

/** Whether all Cloudinary credentials are present. */
const isCloudinaryConfigured = () =>
  Boolean(env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret);

/**
 * Uploads a buffer (image or raw file) to Cloudinary.
 *
 * @param {Buffer} buffer - file bytes (from multer memory storage)
 * @param {{ folder?: string, publicId?: string, resourceType?: "image"|"raw" }} opts
 * @returns {Promise<{ url: string, publicId: string, bytes: number }>}
 */
const uploadBuffer = async (
  buffer,
  { folder = "school-management", publicId, resourceType = "image" } = {}
) => {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in the backend .env file."
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, public_id: publicId, resource_type: resourceType },
      (error, result) => {
        if (error) return reject(new ApiError(500, `Cloudinary upload failed: ${error.message}`));
        resolve({ url: result.secure_url, publicId: result.public_id, bytes: result.bytes });
      }
    );
    stream.end(buffer);
  });
};

module.exports = { uploadBuffer, isCloudinaryConfigured };
