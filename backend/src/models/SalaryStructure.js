const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * SalaryStructure — baseline compensation setup per employee (Teacher, Principal, Staff).
 */
const salaryStructureSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
  
  baseSalary: { type: Number, required: true, default: 0 },
  
  allowances: [
    {
      title: { type: String, required: true, trim: true },
      amount: { type: Number, required: true, default: 0 },
    },
  ],

  deductions: [
    {
      title: { type: String, required: true, trim: true },
      amount: { type: Number, required: true, default: 0 },
    },
  ],

  bankDetails: {
    bankName: { type: String, trim: true, default: "" },
    accountTitle: { type: String, trim: true, default: "" },
    accountNumber: { type: String, trim: true, default: "" },
    iban: { type: String, trim: true, default: "" },
  },

  isActive: { type: Boolean, default: true },
});

module.exports = mongoose.model("SalaryStructure", salaryStructureSchema);
