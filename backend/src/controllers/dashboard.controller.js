const User = require("../models/User.model");
const School = require("../models/School");
const Campus = require("../models/Campus");
const Class = require("../models/Class");
const Attendance = require("../models/Attendance");
const Homework = require("../models/Homework");
const ExamResult = require("../models/ExamResult");
const Notice = require("../models/Notice");
const FeeCollection = require("../models/FeeCollection");
const StaffLeave = require("../models/StaffLeave");
const Book = require("../models/Book");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { publicUser } = require("../services/user.service");
const { getDayRange } = require("../utils/dateUtils");

/**
 * GET /api/dashboard — one endpoint, role-aware.
 * Every count is tenant-scoped (schoolId, and campusId for principal/teacher).
 */
const getDashboard = asyncHandler(async (req, res) => {
  const role = req.user.role;
  let data;

  if (role === "superadmin") {
    const [
      totalSchools,
      activeSchools,
      suspendedSchools,
      pendingAdmins,
      totalAdmins,
      pendingSchoolRequests,
      totalClasses,
      totalStudents,
    ] = await Promise.all([
      School.countDocuments({}),
      School.countDocuments({ isActive: true }),
      School.countDocuments({ isActive: false }),
      User.countDocuments({ role: "admin", approvalStatus: "pending", deletedAt: null }),
      User.countDocuments({ role: "admin", deletedAt: null }),
      require("../models/SchoolRequest").countDocuments({ status: "pending" }),
      Class.countDocuments({}),
      User.countDocuments({ role: "student", deletedAt: null }),
    ]);
    data = {
      role,
      counts: {
        totalSchools,
        activeSchools,
        suspendedSchools,
        pendingAdmins,
        totalAdmins,
        pendingSchoolRequests,
        totalClasses,
        totalStudents,
      },
    };
  } else if (role === "admin") {
    // School-less admin: nothing exists to count yet — never fall back to an
    // unscoped (cross-tenant) aggregation. Return zeros + a noSchool flag so
    // the UI can route straight to the school-creation flow.
    const schoolId = req.user.schoolId;
    if (!schoolId) {
      return success(res, {
        role,
        noSchool: true,
        counts: {
          totalCampuses: 0,
          totalPrincipals: 0,
          totalTeachers: 0,
          totalStudents: 0,
          totalParents: 0,
          totalClasses: 0,
          totalNotices: 0,
          totalFeeCollected: 0,
          pendingStaffLeaves: 0,
          todayAttendance: 0,
        },
      }, "Dashboard fetched — no school yet");
    }

    const [
      totalCampuses,
      totalPrincipals,
      totalTeachers,
      totalStudents,
      totalParents,
      totalClasses,
      totalNoticeCount,
      totalFeeCollected,
      pendingStaffLeaves,
      todayAttendance,
    ] = await Promise.all([
      Campus.countDocuments({ schoolId }),
      User.countDocuments({ schoolId, role: "principal", deletedAt: null }),
      User.countDocuments({ schoolId, role: "teacher", deletedAt: null }),
      User.countDocuments({ schoolId, role: "student", deletedAt: null }),
      User.countDocuments({ schoolId, role: "parent", deletedAt: null }),
      Class.countDocuments({ schoolId }),
      Notice.countDocuments({ schoolId, isActive: true }),
      FeeCollection.aggregate([
        { $match: { schoolId } },
        { $group: { _id: null, total: { $sum: "$amountPaid" } } },
      ]),
      StaffLeave.countDocuments({ schoolId, status: "pending" }),
      Attendance.countDocuments({ schoolId, date: getDayRange(new Date()), status: "present" }),
    ]);

    const feeAmount = totalFeeCollected[0]?.total || 0;

    data = {
      role,
      counts: {
        totalCampuses,
        totalPrincipals,
        totalTeachers,
        totalStudents,
        totalParents,
        totalClasses,
        totalNotices: totalNoticeCount,
        totalFeeCollected: feeAmount,
        pendingStaffLeaves,
        todayAttendance,
      },
    };
  } else if (role === "principal") {
    const { schoolId, campusId } = req.user;
    const [
      totalTeachers,
      totalStudents,
      totalParents,
      totalClasses,
      recentAdmissions,
      todayAttendance,
      pendingLeaves,
    ] = await Promise.all([
      User.countDocuments({ schoolId, campusId, role: "teacher", deletedAt: null }),
      User.countDocuments({ schoolId, campusId, role: "student", deletedAt: null }),
      User.countDocuments({ schoolId, campusId, role: "parent", deletedAt: null }),
      Class.countDocuments({ schoolId, campusId }),
      User.find({ schoolId, campusId, role: "student", deletedAt: null })
        .sort({ createdAt: -1 })
        .limit(5),
      Attendance.countDocuments({ schoolId, campusId, date: getDayRange(new Date()), status: "present" }),
      StaffLeave.countDocuments({ schoolId, campusId, status: "pending" }),
    ]);

    data = {
      role,
      counts: {
        totalTeachers,
        totalStudents,
        totalParents,
        totalClasses,
        todayAttendance,
        pendingLeaves,
      },
      lists: { recentAdmissions: recentAdmissions.map(publicUser) },
    };
  } else if (role === "teacher") {
    const teacher = await User.findById(req.user.id);
    const classIds = teacher?.classIds || [];
    const [studentsInClasses, totalHomeworkCount, notices] = await Promise.all([
      classIds.length
        ? User.countDocuments({ schoolId: req.user.schoolId, role: "student", deletedAt: null, classId: { $in: classIds } })
        : 0,
      Homework.countDocuments({ teacherId: req.user.id }),
      Notice.find({ schoolId: req.user.schoolId, targetAudience: { $in: ["all", "teachers"] } })
        .sort({ date: -1 })
        .limit(5),
    ]);
    data = {
      role,
      counts: { assignedClasses: classIds.length, studentsInClasses, totalHomeworkCount },
      lists: { notices },
    };
  } else if (role === "student") {
    const student = await User.findById(req.user.id);
    const today = new Date();
    today.setHours(0,0,0,0);

    const [attendanceCount, recentResults, homeworkList, notices] = await Promise.all([
      Attendance.countDocuments({ userId: req.user.id, status: "present" }),
      ExamResult.find({ studentId: req.user.id })
        .populate("examId", "title")
        .sort({ createdAt: -1 })
        .limit(5),
      student?.classId ? Homework.find({ classId: student.classId }).sort({ dueDate: 1 }).limit(5) : [],
      Notice.find({ schoolId: req.user.schoolId, targetAudience: { $in: ["all", "students"] } })
        .sort({ date: -1 })
        .limit(5),
    ]);

    data = {
      role,
      profile: student ? publicUser(student) : null,
      counts: { presentDays: attendanceCount },
      lists: { recentResults, homeworkList, notices },
    };
  } else if (role === "parent") {
    const parent = await User.findById(req.user.id);
    const children = parent?.childrenIds?.length
      ? await User.find({ _id: { $in: parent.childrenIds }, deletedAt: null, isActive: true }).select("name grNumber classId isActive")
      : [];

    const notices = await Notice.find({ schoolId: req.user.schoolId, targetAudience: { $in: ["all", "parents"] } })
      .sort({ date: -1 })
      .limit(5);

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
        notices,
      },
    };
  } else {
    data = { role, message: "No dashboard defined for this role" };
  }

  return success(res, data, "Dashboard fetched");
});

module.exports = { getDashboard };
