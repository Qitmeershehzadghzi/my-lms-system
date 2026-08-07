const User = require("../models/User.model");
const School = require("../models/School");
const Campus = require("../models/Campus");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { publicUser } = require("../services/user.service");

// Modules that do not exist yet (Classes/Attendance/Homework/…) return an
// explicit "not available" marker so frontends can render placeholders.
const NOT_AVAILABLE = { available: false, message: "Module not implemented yet" };

/**
 * GET /api/dashboard — one endpoint, role-aware.
 * Every count is tenant-scoped (schoolId, and campusId for principal/teacher).
 */
const getDashboard = asyncHandler(async (req, res) => {
  const role = req.user.role;
  let data;

  if (role === "superadmin") {
    const [totalSchools, activeSchools, suspendedSchools, pendingAdmins, totalAdmins, pendingSchoolRequests] = await Promise.all([
      School.countDocuments({}),
      School.countDocuments({ isActive: true }),
      School.countDocuments({ isActive: false }),
      User.countDocuments({ role: "admin", approvalStatus: "pending", deletedAt: null }),
      User.countDocuments({ role: "admin", deletedAt: null }),
      require("../models/SchoolRequest").countDocuments({ status: "pending" }),
    ]);
    data = {
      role,
      counts: { totalSchools, activeSchools, suspendedSchools, pendingAdmins, totalAdmins, pendingSchoolRequests },
    };
  } else if (role === "admin") {
    const schoolId = req.user.schoolId;
    const [totalCampuses, totalPrincipals, totalTeachers, totalStudents, totalParents] = await Promise.all([
      Campus.countDocuments({ schoolId }),
      User.countDocuments({ schoolId, role: "principal", deletedAt: null }),
      User.countDocuments({ schoolId, role: "teacher", deletedAt: null }),
      User.countDocuments({ schoolId, role: "student", deletedAt: null }),
      User.countDocuments({ schoolId, role: "parent", deletedAt: null }),
    ]);
    data = { role, counts: { totalCampuses, totalPrincipals, totalTeachers, totalStudents, totalParents } };
  } else if (role === "principal") {
    const { schoolId, campusId } = req.user;
    const [totalTeachers, totalStudents, totalParents] = await Promise.all([
      User.countDocuments({ schoolId, campusId, role: "teacher", deletedAt: null }),
      User.countDocuments({ schoolId, campusId, role: "student", deletedAt: null }),
      User.countDocuments({ schoolId, campusId, role: "parent", deletedAt: null }),
    ]);
    // Classes module is pending — count distinct classIds referenced by campus students.
    const classIds = await User.distinct("classId", { schoolId, campusId, role: "student", deletedAt: null });
    const recentAdmissions = await User.find({ schoolId, campusId, role: "student", deletedAt: null })
      .sort({ createdAt: -1 })
      .limit(5);
    data = {
      role,
      counts: { totalTeachers, totalStudents, totalParents, totalClasses: classIds.filter(Boolean).length },
      lists: { recentAdmissions: recentAdmissions.map(publicUser) },
      modules: { attendance: NOT_AVAILABLE },
    };
  } else if (role === "teacher") {
    const teacher = await User.findById(req.user.id);
    const classIds = teacher?.classIds || [];
    const studentsInClasses = classIds.length
      ? await User.countDocuments({ schoolId: req.user.schoolId, role: "student", deletedAt: null, classId: { $in: classIds } })
      : 0;
    data = {
      role,
      counts: { assignedClasses: classIds.length, studentsInClasses },
      modules: { attendance: NOT_AVAILABLE, homework: NOT_AVAILABLE },
    };
  } else if (role === "student") {
    const student = await User.findById(req.user.id);
    data = {
      role,
      profile: student ? publicUser(student) : null,
      modules: { attendance: NOT_AVAILABLE, homework: NOT_AVAILABLE, timetable: NOT_AVAILABLE, results: NOT_AVAILABLE },
    };
  } else if (role === "parent") {
    const parent = await User.findById(req.user.id);
    const children = parent?.childrenIds?.length
      ? await User.find({ _id: { $in: parent.childrenIds }, deletedAt: null, isActive: true }).select("name grNumber classId isActive")
      : [];
    data = {
      role,
      counts: { children: children.length },
      lists: {
        children: children.map((c) => ({
          id: c._id.toString(),
          name: c.name,
          grNumber: c.grNumber || "",
          classId: c.classId ? c.classId.toString() : null,
          isActive: c.isActive,
        })),
      },
      modules: { attendance: NOT_AVAILABLE, homework: NOT_AVAILABLE, results: NOT_AVAILABLE },
    };
  } else {
    data = { role, message: "No dashboard defined for this role" };
  }

  return success(res, data, "Dashboard fetched");
});

module.exports = { getDashboard };
