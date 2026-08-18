const mongoose = require("mongoose");
const { createSchema } = require("./base");

const feeStructureSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  title: { type: String, required: true, trim: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", default: null, index: true },
  feeType: { 
    type: String, 
    required: true, 
    enum: ["Tuition Fee", "Admission Fee", "Exam Fee", "Transport Fee", "Library Fee", "Miscellaneous"], 
    default: "Tuition Fee" 
  },
  amount: { type: Number, required: true },
  dueDate: { type: Date, required: true },
  frequency: { type: String, enum: ["One-Time", "Monthly", "Termly", "Yearly"], default: "Monthly" },
  isActive: { type: Boolean, default: true },

  // Module 3 — Fee Concession Engine. Rules are evaluated at challan
  // generation time (concession.service). Values are NOT hard-coded: they are
  // configured per school here.
  discountRules: [
    {
      code: { type: String, trim: true }, // "SIBLING_2", "SIBLING_3", "STAFF_CHILD", "MERIT_SCHOLARSHIP", "CUSTOM"
      label: { type: String, trim: true, default: "" },
      discountType: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
      value: { type: Number, default: 0 }, // 20 = 20%, or fixed PKR amount
      priority: { type: Number, default: 0 }, // higher wins when several apply
      appliesTo: {
        type: String,
        enum: ["all", "siblings", "staffChildren", "merit", "custom"],
        default: "all",
      },
      startDate: { type: Date, default: null },
      endDate: { type: Date, default: null },
      isActive: { type: Boolean, default: true },
    },
  ],
});

feeStructureSchema.index({ schoolId: 1, campusId: 1, isActive: 1 });

module.exports = mongoose.model("FeeStructure", feeStructureSchema);
