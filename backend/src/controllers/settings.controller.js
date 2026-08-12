const SystemSettings = require("../models/SystemSettings");
const School = require("../models/School");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

const getSettings = asyncHandler(async (req, res) => {
  const schoolId = req.user.schoolId;
  if (!schoolId && req.user.role !== "superadmin") {
    throw new ApiError(400, "School ID missing from session");
  }

  let settings = null;
  if (schoolId) {
    settings = await SystemSettings.findOne({ schoolId });
    if (!settings) {
      const school = await School.findById(schoolId);
      settings = await SystemSettings.create({
        schoolId,
        schoolName: school ? school.name : "School Workspace",
        contactEmail: school ? school.contactEmail : "",
        contactPhone: school ? school.contactPhone : "",
      });
    }
  } else {
    // Default platform settings fallback for SuperAdmin
    settings = {
      academicYear: "2026-2027",
      currency: "PKR",
      timezone: "Asia/Karachi",
      allowStudentLogin: true,
      autoAttendance: false,
    };
  }

  return success(res, settings, "System settings fetched");
});

const updateSettings = asyncHandler(async (req, res) => {
  const schoolId = req.user.schoolId;
  if (!schoolId && req.user.role !== "superadmin") {
    throw new ApiError(400, "School ID missing");
  }

  let settings = await SystemSettings.findOne({ schoolId });
  if (!settings && schoolId) {
    settings = new SystemSettings({ schoolId });
  }

  const fields = ["academicYear", "currency", "timezone", "allowStudentLogin", "autoAttendance", "schoolName", "contactPhone", "contactEmail"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) settings[f] = req.body[f];
  });

  await settings.save();
  return success(res, settings, "System settings updated");
});

module.exports = {
  getSettings,
  updateSettings,
};
