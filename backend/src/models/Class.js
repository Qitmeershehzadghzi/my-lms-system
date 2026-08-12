const mongoose = require("mongoose");
const { createSchema } = require("./base");

const classSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  name: { type: String, required: true, trim: true },
  grade: { type: String, required: true, trim: true },
  section: { type: String, trim: true, default: "A" },
  classTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  room: { type: String, trim: true, default: "" },
  capacity: { type: Number, default: 40 },
  subjects: [{ type: String, trim: true }],
  isActive: { type: Boolean, default: true },
});

classSchema.index({ schoolId: 1, campusId: 1, grade: 1, section: 1 }, { unique: true });

module.exports = mongoose.model("Class", classSchema);
