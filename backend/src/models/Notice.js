const mongoose = require("mongoose");
const { createSchema } = require("./base");

const noticeSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  title: { type: String, required: true, trim: true },
  content: { type: String, required: true, trim: true },
  targetAudience: { 
    type: String, 
    enum: ["all", "students", "teachers", "parents"], 
    default: "all" 
  },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
  date: { type: Date, default: Date.now },
  publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  isActive: { type: Boolean, default: true },
});

module.exports = mongoose.model("Notice", noticeSchema);
