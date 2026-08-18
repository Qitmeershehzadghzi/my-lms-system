const Payroll = require("../models/Payroll");
const SalaryStructure = require("../models/SalaryStructure");
const StaffAttendance = require("../models/StaffAttendance");
const StaffLeave = require("../models/StaffLeave");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");

/**
 * Automates bulk payroll generation for school staff for a given month.
 * Calculates attendance metrics and applies deductions for unpaid absences.
 */
const generateMonthlyPayroll = asyncHandler(async (req, res) => {
  const { month, workingDays, campusId } = req.body;
  if (!month) throw new ApiError(400, "month is required (e.g. 'August 2026')");

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);
  const totalWorkingDays = Number(workingDays) || 30;

  // Fetch all active staff and teachers in target scope
  const staffFilter = {
    schoolId: targetSchoolId,
    role: { $in: ["teacher", "staff", "principal"] },
    isActive: true,
    deletedAt: null,
  };
  if (targetCampusId) staffFilter.campusId = targetCampusId;

  const staffMembers = await User.find(staffFilter);
  if (staffMembers.length === 0) {
    throw new ApiError(400, "No active staff members found");
  }

  // Parse month date bounds for attendance lookup
  // Supports "August 2026", "2026-08", etc.
  let monthStart = new Date();
  let monthEnd = new Date();
  const parsedDate = new Date(Date.parse(month.length === 7 ? `${month}-01` : `01 ${month}`));
  if (!isNaN(parsedDate.getTime())) {
    monthStart = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1);
    monthEnd = new Date(parsedDate.getFullYear(), parsedDate.getMonth() + 1, 0, 23, 59, 59, 999);
  }

  const generatedRecords = [];

  for (const staff of staffMembers) {
    // 1. Fetch or default Salary Structure
    let structure = await SalaryStructure.findOne({ staffId: staff._id });
    if (!structure) {
      const defaultBase = staff.role === "principal" ? 65000 : staff.role === "teacher" ? 35000 : 25000;
      structure = await SalaryStructure.create({
        schoolId: targetSchoolId,
        campusId: staff.campusId || targetCampusId,
        staffId: staff._id,
        baseSalary: defaultBase,
        allowances: [{ title: "Conveyance Allowance", amount: 2000 }],
        deductions: [],
      });
    }

    // 2. Aggregate Attendance for the billing month
    const attendanceRecords = await StaffAttendance.find({
      schoolId: targetSchoolId,
      staffId: staff._id,
      date: { $gte: monthStart, $lte: monthEnd },
    });

    let presentDays = 0;
    let absentDays = 0;
    let leaveDays = 0;
    let lateDays = 0;

    attendanceRecords.forEach((a) => {
      if (a.status === "present") presentDays += 1;
      else if (a.status === "absent") absentDays += 1;
      else if (a.status === "leave") leaveDays += 1;
      else if (a.status === "late") {
        lateDays += 1;
        presentDays += 1;
      }
    });

    // 3. Check approved leaves
    const approvedLeaves = await StaffLeave.find({
      schoolId: targetSchoolId,
      staffId: staff._id,
      status: "approved",
      startDate: { $lte: monthEnd },
      endDate: { $gte: monthStart },
    });

    const isUnpaidAbsence = absentDays > 0;
    // Calculation: (BaseSalary / totalWorkingDays) * absentDays
    const perDayRate = structure.baseSalary / totalWorkingDays;
    const leaveDeduction = Math.round(perDayRate * absentDays);

    const totalAllowances = (structure.allowances || []).reduce((s, a) => s + (a.amount || 0), 0);
    const fixedDeductions = (structure.deductions || []).reduce((s, d) => s + (d.amount || 0), 0);

    const netSalary = Math.max(0, structure.baseSalary + totalAllowances - fixedDeductions - leaveDeduction);

    const filter = {
      schoolId: targetSchoolId,
      campusId: staff.campusId || targetCampusId,
      staffId: staff._id,
      month,
    };

    const update = {
      baseSalary: structure.baseSalary,
      totalAllowances,
      allowanceBreakdown: structure.allowances,
      fixedDeductions,
      deductionBreakdown: structure.deductions,
      attendanceSummary: {
        totalWorkingDays,
        presentDays,
        absentDays,
        leaveDays,
        lateDays,
      },
      leaveDeductions: leaveDeduction,
      bonus: 0,
      netSalary,
      status: "pending",
      generatedBy: req.user.id,
    };

    const record = await Payroll.findOneAndUpdate(filter, update, { upsert: true, new: true, setDefaultsOnInsert: true });
    generatedRecords.push(record);
  }

  return success(
    res,
    {
      count: generatedRecords.length,
      month,
      sampleNetSalary: generatedRecords[0]?.netSalary,
    },
    `Generated payroll for ${generatedRecords.length} staff members for ${month}`,
    201
  );
});

const getPayroll = asyncHandler(async (req, res) => {
  const { month, campusId, status, staffId, search } = req.query;
  const filter = { ...req.tenantFilter };

  if (month) filter.month = month;
  if (campusId) filter.campusId = campusId;
  if (status && status !== "all") filter.status = status;
  if (staffId) filter.staffId = staffId;

  const records = await Payroll.find(filter)
    .populate("staffId", "name email role phone grNumber")
    .sort({ createdAt: -1 });

  let result = records;
  if (search) {
    const s = search.toLowerCase();
    result = records.filter(
      (r) =>
        r.staffId?.name?.toLowerCase().includes(s) ||
        r.staffId?.email?.toLowerCase().includes(s) ||
        r.staffId?.grNumber?.toLowerCase().includes(s)
    );
  }

  return success(res, result, "Payroll records fetched");
});

const paySalary = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { paymentMethod, transactionRef, remarks } = req.body;

  const record = await Payroll.findOne({ _id: id, ...req.tenantFilter });
  if (!record) throw new ApiError(404, "Payroll record not found");

  record.status = "paid";
  record.paymentDate = new Date();
  record.paymentMethod = paymentMethod || "Bank Transfer";
  record.transactionRef = transactionRef || `SAL-${Date.now()}`;
  record.remarks = remarks || record.remarks || "";

  await record.save();

  return success(res, record, "Salary marked as PAID successfully");
});

const mySalarySlips = asyncHandler(async (req, res) => {
  const records = await Payroll.find({
    ...req.tenantFilter,
    staffId: req.user.id,
  }).sort({ createdAt: -1 });

  return success(res, records, "My salary payslips fetched");
});

const getSalaryStructures = asyncHandler(async (req, res) => {
  const { campusId } = req.query;
  const filter = { ...req.tenantFilter };
  if (campusId) filter.campusId = campusId;

  const structures = await SalaryStructure.find(filter)
    .populate("staffId", "name email role phone grNumber")
    .sort({ createdAt: -1 });

  return success(res, structures, "Salary structures fetched");
});

const saveSalaryStructure = asyncHandler(async (req, res) => {
  const { staffId, baseSalary, allowances, deductions, bankDetails, campusId } = req.body;
  if (!staffId || baseSalary === undefined) {
    throw new ApiError(400, "staffId and baseSalary are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const filter = { schoolId: targetSchoolId, staffId };
  const update = {
    campusId: targetCampusId,
    baseSalary: Number(baseSalary),
    allowances: Array.isArray(allowances) ? allowances : [],
    deductions: Array.isArray(deductions) ? deductions : [],
    bankDetails: bankDetails || {},
    isActive: true,
  };

  const structure = await SalaryStructure.findOneAndUpdate(filter, update, { upsert: true, new: true, setDefaultsOnInsert: true })
    .populate("staffId", "name email role phone grNumber");

  return success(res, structure, "Salary structure saved successfully");
});

module.exports = {
  generateMonthlyPayroll,
  getPayroll,
  paySalary,
  mySalarySlips,
  getSalaryStructures,
  saveSalaryStructure,
};
