const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * Payroll — monthly generated payslip/salary record for staff.
 * Integrates directly with StaffAttendance & StaffLeave for automatic absence deductions.
 */
const payrollSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  month: { type: String, required: true, trim: true }, // e.g. "August 2026"
  
  baseSalary: { type: Number, required: true },
  totalAllowances: { type: Number, default: 0 },
  allowanceBreakdown: [
    {
      title: { type: String, trim: true },
      amount: { type: Number, default: 0 },
    },
  ],

  fixedDeductions: { type: Number, default: 0 },
  deductionBreakdown: [
    {
      title: { type: String, trim: true },
      amount: { type: Number, default: 0 },
    },
  ],

  attendanceSummary: {
    totalWorkingDays: { type: Number, default: 30 },
    presentDays: { type: Number, default: 0 },
    absentDays: { type: Number, default: 0 },
    leaveDays: { type: Number, default: 0 },
    lateDays: { type: Number, default: 0 },
  },

  leaveDeductions: { type: Number, default: 0 }, // calculated from unpaid absences
  bonus: { type: Number, default: 0 },
  netSalary: { type: Number, required: true },

  status: {
    type: String,
    enum: ["pending", "paid", "cancelled"],
    default: "pending",
    index: true,
  },

  paymentDate: { type: Date, default: null },
  paymentMethod: {
    type: String,
    enum: ["Cash", "Bank Transfer", "Cheque", "Online", ""],
    default: "",
  },
  transactionRef: { type: String, trim: true, default: "" },
  remarks: { type: String, trim: true, default: "" },
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
});

payrollSchema.index({ schoolId: 1, campusId: 1, staffId: 1, month: 1 }, { unique: true });

module.exports = mongoose.model("Payroll", payrollSchema);
