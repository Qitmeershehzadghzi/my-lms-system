const mongoose = require("mongoose");
const { createSchema } = require("./base");

const bookBorrowSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  bookId: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  issueDate: { type: Date, default: Date.now },
  dueDate: { type: Date, required: true },
  returnDate: { type: Date, default: null },
  status: { type: String, enum: ["issued", "returned", "overdue"], default: "issued" },
});

module.exports = mongoose.model("BookBorrow", bookBorrowSchema);
