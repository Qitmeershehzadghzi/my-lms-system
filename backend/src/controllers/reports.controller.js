const User = require("../models/User.model");
const Class = require("../models/Class.model");
const { FeeRecord } = require("../models/Fee.model");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// admin-panel _app.reports overview — combines counts across modules
const getOverview = asyncHandler(async (req, res) => {
  const schoolId = req.user.schoolId;
  const [students, teachers, classes, feeRecords] = await Promise.all([
    User.countDocuments({ schoolId, role: "student" }),
    User.countDocuments({ schoolId, role: "teacher" }),
    Class.countDocuments({ schoolId }),
    FeeRecord.find({ schoolId }),
  ]);

  const totalCollected = feeRecords.reduce((sum, r) => sum + r.paid, 0);
  const totalDue = feeRecords.reduce((sum, r) => sum + (r.totalAmount - r.paid), 0);

  return success(res, { students, teachers, classes, totalCollected, totalDue }, "Reports overview fetched");
});

module.exports = { getOverview };
