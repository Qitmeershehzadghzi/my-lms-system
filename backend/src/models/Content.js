const mongoose = require("mongoose");
const { createSchema } = require("./base");

const contentSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: "" },
  fileUrl: { type: String, required: true, trim: true },
  fileType: { type: String, trim: true, default: "pdf" },
  targetRole: { type: String, enum: ["all", "students", "teachers"], default: "all" },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", default: null },
  subject: { type: String, trim: true, default: "" },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  // Teacher uploads can be held for admin approval before students see them.
  approval: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "approved",
    index: true,
  },
});

module.exports = mongoose.model("Content", contentSchema);
