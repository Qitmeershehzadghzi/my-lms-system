const mongoose = require("mongoose");
const { createSchema } = require("./base");

const feeCollectionSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  // Nullable — challan-based payments (manual challan pay + provider webhooks)
  // do not map to a single fee structure.
  feeStructureId: { type: mongoose.Schema.Types.ObjectId, ref: "FeeStructure", default: null },
  amountPaid: { type: Number, required: true },
  totalDue: { type: Number, required: true },
  paymentDate: { type: Date, required: true, default: Date.now },
  paymentMethod: {
    type: String,
    enum: [
      "Cash", "cash",
      "Online", "online",
      "Cheque", "cheque",
      "Bank Transfer", "bank_transfer",
      "Raast", "raast",
      "JazzCash", "jazzcash",
      "EasyPaisa", "Easypaisa", "easypaisa",
      "Card", "card", "debit_card", "credit_card",
      ""
    ],
    default: "Cash",
  },
  status: { type: String, enum: ["paid", "partial", "pending", "refunded"], default: "paid" },
  receiptNo: { type: String, required: true, unique: true },
  remarks: { type: String, trim: true, default: "" },
  collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

  // Module 3 — concession snapshot so reports can split original vs net.
  concession: {
    originalAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    discountReason: { type: String, trim: true, default: "" },
    discountRuleCode: { type: String, trim: true, default: "" },
  },

  // Module 4 — automated payment provider linkage (optional, manual flows empty).
  provider: {
    provider: { type: String, enum: ["", "1bill", "1link", "jazzcash", "easypaisa", "raast", "card", "bank_transfer"], default: "" },
    transactionRef: { type: String, trim: true, default: "" },
    paymentMode: { type: String, trim: true, default: "" },
    idempotencyKey: { type: String, trim: true, default: "" },
    challanId: { type: mongoose.Schema.Types.ObjectId, ref: "FeeChallan", default: null },
  },
});

feeCollectionSchema.index({ schoolId: 1, "provider.provider": 1 });

module.exports = mongoose.model("FeeCollection", feeCollectionSchema);
