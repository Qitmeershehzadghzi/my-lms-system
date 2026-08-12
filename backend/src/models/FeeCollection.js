const mongoose = require("mongoose");
const { createSchema } = require("./base");

const feeCollectionSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  feeStructureId: { type: mongoose.Schema.Types.ObjectId, ref: "FeeStructure", required: true },
  amountPaid: { type: Number, required: true },
  totalDue: { type: Number, required: true },
  paymentDate: { type: Date, required: true, default: Date.now },
  paymentMethod: { type: String, enum: ["Cash", "Online", "Cheque", "Bank Transfer"], default: "Cash" },
  status: { type: String, enum: ["paid", "partial", "pending"], default: "paid" },
  receiptNo: { type: String, required: true, unique: true },
  remarks: { type: String, trim: true, default: "" },
  collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
});

module.exports = mongoose.model("FeeCollection", feeCollectionSchema);
