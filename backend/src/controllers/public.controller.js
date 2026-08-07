const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

/**
 * GET /api/public/qr/:code — PUBLIC QR-gate lookup (no auth).
 *
 * A gate/attendance scanner scans the QR on the ID card, which contains the
 * user's unique qrCode string. This endpoint returns minimal identity info so
 * the gate can validate the person without exposing sensitive data.
 */
const getQrIdentity = asyncHandler(async (req, res) => {
  const { code } = req.params;
  if (!code || code.length < 8) throw new ApiError(400, "Invalid QR code");

  const user = await User.findOne({ qrCode: code })
    .populate("schoolId", "name code")
    .populate("campusId", "name campusNo");

  if (!user) throw new ApiError(404, "Invalid QR code");

  return success(
    res,
    {
      id: user._id.toString(),
      name: user.name,
      role: user.role,
      grNumber: user.grNumber || "",
      isValid: user.isActive,
      school: user.schoolId ? { id: user.schoolId._id.toString(), name: user.schoolId.name, code: user.schoolId.code } : null,
      campus: user.campusId ? { id: user.campusId._id.toString(), name: user.campusId.name, campusNo: user.campusId.campusNo } : null,
    },
    "QR identity"
  );
});

module.exports = { getQrIdentity };
