const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");

// admin-panel feeApi.getStructure()/updateStructure() — fee amount defined per class/category
const feeStructureSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    term: { type: String, required: true, trim: true },
    amount: { type: Number, required: true },
  },
  { timestamps: true }
);
feeStructureSchema.plugin(idTransformPlugin);

const paymentSchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    amount: { type: Number, required: true },
    method: { type: String, enum: ["cash", "bank_transfer", "jazzcash", "easypaisa", "other"], default: "cash" },
    reference: { type: String, required: true }, // e.g. "CHL-0001"
  },
  { _id: true } // keep ids so the admin-panel payment history rows have stable keys
);

// CONTRACT NOTE: frontend/ expects `amount` as the total fee size.
// admin-panel/ expects `total` as the total fee size.
// Canonical DB field is `totalAmount` — both `amount` and `total` are exposed as virtuals.
const feeRecordSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    term: { type: String, required: true, trim: true },
    totalAmount: { type: Number, required: true },
    paid: { type: Number, default: 0 },
    status: { type: String, enum: ["paid", "partial", "due"], default: "due" },
    dueDate: { type: String, trim: true }, // admin-panel DueReports column
    payments: [paymentSchema],
  },
  { timestamps: true }
);

feeRecordSchema.virtual("amount").get(function () {
  return this.totalAmount;
});
feeRecordSchema.virtual("total").get(function () {
  return this.totalAmount;
});

feeRecordSchema.plugin(idTransformPlugin);

module.exports = {
  FeeStructure: mongoose.model("FeeStructure", feeStructureSchema),
  FeeRecord: mongoose.model("FeeRecord", feeRecordSchema),
};
