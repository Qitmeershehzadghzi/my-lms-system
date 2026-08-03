const School = require("../models/School.model");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");

// @route POST /api/schools  (superadmin only)
const createSchool = asyncHandler(async (req, res) => {
  const school = await School.create(req.body);
  return success(res, school, "School created", 201);
});

// @route GET /api/schools  (superadmin — admin-panel schoolApi.getSchools())
const getSchools = asyncHandler(async (req, res) => {
  const schools = await School.find();
  // Attach live student/teacher counts (admin-panel expects these on the school object)
  const withCounts = await Promise.all(
    schools.map(async (school) => {
      const [students, teachers] = await Promise.all([
        User.countDocuments({ schoolId: school._id, role: "student" }),
        User.countDocuments({ schoolId: school._id, role: "teacher" }),
      ]);
      const obj = school.toJSON();
      obj.students = students;
      obj.teachers = teachers;
      return obj;
    })
  );
  return success(res, withCounts, "Schools fetched");
});

const getSchoolById = asyncHandler(async (req, res) => {
  const school = await School.findById(req.params.id);
  if (!school) throw new ApiError(404, "School not found");
  return success(res, school, "School fetched");
});

const updateSchool = asyncHandler(async (req, res) => {
  if (req.user.role !== "superadmin" && String(req.user.schoolId) !== req.params.id) {
    throw new ApiError(403, "You can only update your own school");
  }
  const school = await School.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!school) throw new ApiError(404, "School not found");
  return success(res, school, "School updated");
});

module.exports = { createSchool, getSchools, getSchoolById, updateSchool };
