const mongoose = require("mongoose");
const { createSchema } = require("./base");

const examSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  title: { type: String, required: true, trim: true },
  examType: { type: String, required: true, enum: ["Midterm", "Final", "Monthly Test", "Quiz", "Terminal"], default: "Midterm" },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { type: String, enum: ["scheduled", "active", "completed"], default: "scheduled" },
  description: { type: String, trim: true, default: "" },
  isActive: { type: Boolean, default: true },
});

module.exports = mongoose.model("Exam", examSchema);
