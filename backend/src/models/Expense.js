const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * Expense — school and campus operating expenses ledger.
 * Categories tailored for Pakistani schools (Salaries, Utilities, Maintenance, Rent, Transport, etc.).
 */
const expenseSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    required: true,
    enum: [
      "Salaries",
      "Utilities",
      "Maintenance",
      "Stationery & Printing",
      "Rent",
      "Transport & Fuel",
      "Events & Functions",
      "Lab & IT",
      "Marketing",
      "Miscellaneous",
    ],
    default: "Miscellaneous",
    index: true,
  },
  amount: { type: Number, required: true, min: 0 },
  date: { type: Date, required: true, default: Date.now, index: true },
  paymentMethod: {
    type: String,
    enum: ["Cash", "Bank Transfer", "Cheque", "Online", "JazzCash", "EasyPaisa"],
    default: "Cash",
  },
  paidTo: { type: String, trim: true, default: "" },
  referenceNo: { type: String, trim: true, default: "" }, // e.g. Bill #, Cheque #
  receiptUrl: { type: String, trim: true, default: "" },
  remarks: { type: String, trim: true, default: "" },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
});

module.exports = mongoose.model("Expense", expenseSchema);
