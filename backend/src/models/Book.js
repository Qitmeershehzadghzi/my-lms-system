const mongoose = require("mongoose");
const { createSchema } = require("./base");

const bookSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  title: { type: String, required: true, trim: true },
  author: { type: String, required: true, trim: true },
  isbn: { type: String, trim: true, default: "" },
  category: { type: String, trim: true, default: "General" },
  quantity: { type: Number, required: true, default: 1 },
  available: { type: Number, required: true, default: 1 },
  rackNo: { type: String, trim: true, default: "" },
});

module.exports = mongoose.model("Book", bookSchema);
