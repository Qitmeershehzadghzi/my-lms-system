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
});

module.exports = mongoose.model("FeeStructure", feeStructureSchema);
