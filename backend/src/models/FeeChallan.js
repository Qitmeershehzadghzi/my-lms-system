const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * FeeChallan — monthly/termly fee vouchers generated for students.
 * Supports Pakistani 3-part bank fee challan standards (Bank, School, Student copy).
 * Includes past arrears, current fee heads, late fee surcharges, and payment tracking.
 */
const feeChallanSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true, index: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

  challanNo: { type: String, required: true, unique: true, trim: true },
  month: { type: String, required: true, trim: true }, // e.g. "August 2026"
  issueDate: { type: Date, required: true, default: Date.now },
  dueDate: { type: Date, required: true },

  feeHeads: [
    {
      title: { type: String, required: true, trim: true },
      amount: { type: Number, required: true, default: 0 },
    },
  ],

  currentFeeAmount: { type: Number, required: true, default: 0 },
  arrears: { type: Number, default: 0 },
  lateFee: { type: Number, default: 0 },
  payableWithinDueDate: { type: Number, required: true },
  payableAfterDueDate: { type: Number, required: true },

  status: {
    type: String,
    enum: ["unpaid", "paid", "partial", "under_verification", "cancelled", "refunded"],
    default: "unpaid",
    index: true,
  },
  currency: { type: String, default: "PKR" },
  paidAmount: { type: Number, default: 0 },
  paidDate: { type: Date, default: null },
  paymentMethod: {
    type: String,
    enum: [
      "Cash", "cash",
      "Online", "online",
      "Bank Transfer", "bank_transfer",
      "Cheque", "cheque",
      "JazzCash", "jazzcash",
      "EasyPaisa", "Easypaisa", "easypaisa",
      "Raast", "raast",
      "Card", "card", "debit_card", "credit_card",
      ""
    ],
    default: "",
  },
  receiptNo: { type: String, trim: true, default: "" },
  collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  remarks: { type: String, trim: true, default: "" },

  // --- Module 3 — Fee Concession snapshot (displayed on the challan & kept
  // separate from the ledger so financial reporting stays accurate) ---
  concession: {
    originalAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    discountReason: { type: String, trim: true, default: "" },
    discountRuleCode: { type: String, trim: true, default: "" },
  },

  // --- Module 4 — automated payment & gateway tracking ---
  consumerNumber: { type: String, trim: true, default: "", index: true },
  payment: {
    provider: {
      type: String,
      enum: ["", "1bill", "1link", "jazzcash", "easypaisa", "raast", "card", "bank_transfer"],
      default: "",
    },
    transactionRef: { type: String, trim: true, default: "" },
    paymentMode: { type: String, trim: true, default: "" }, // IBFT / JazzCash / Card / Raast
    responseCode: { type: String, trim: true, default: "" },
    attempts: { type: Number, default: 0 },
    lastError: { type: String, trim: true, default: "" },
    reconciledAt: { type: Date, default: null },
    // Idempotency guard per provider transaction
    idempotencyKey: { type: String, trim: true, default: "" },
  },

  // --- Bank & Raast manual proof verification queue ---
  paymentProof: {
    screenshotUrl: { type: String, default: "" },
    transactionId: { type: String, trim: true, default: "" },
    senderAccount: { type: String, trim: true, default: "" },
    amount: { type: Number, default: 0 },
    paymentMethod: { type: String, default: "Raast" },
    submittedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["none", "submitted", "approved", "rejected"],
      default: "none",
    },
    rejectedReason: { type: String, default: "" },
    approvedAt: { type: Date, default: null },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
});

feeChallanSchema.index({ schoolId: 1, campusId: 1, classId: 1, month: 1, studentId: 1 });
feeChallanSchema.index({ schoolId: 1, "paymentProof.status": 1 });
// Automated-payment lookup (Module 4): find challan by consumer number.
feeChallanSchema.index({ consumerNumber: 1, schoolId: 1 });
// Reconciliation queries (Module 7 reporting).
feeChallanSchema.index({ schoolId: 1, "payment.provider": 1, status: 1 });

module.exports = mongoose.model("FeeChallan", feeChallanSchema);
