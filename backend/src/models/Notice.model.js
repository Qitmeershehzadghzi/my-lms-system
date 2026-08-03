const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");

// CONTRACT NOTE: frontend/ uses audience "school" or "class".
// admin-panel/ uses audience "all" instead of "school".
// We store canonical "school" in the DB, and the controller accepts
// either "all" or "school" as input, normalizing to "school".
const noticeSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true },
    audience: { type: String, enum: ["school", "class"], default: "school" },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", default: null },
    pinned: { type: Boolean, default: false },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    category: { type: String, enum: ["general", "exam", "fee", "event"], default: "general" }, // admin-panel Notices
    author: { type: String, trim: true, default: "School Office" }, // admin-panel Notices
  },
  { timestamps: true }
);

noticeSchema.virtual("postedAt").get(function () {
  return this.createdAt;
});

noticeSchema.plugin(idTransformPlugin);

module.exports = mongoose.model("Notice", noticeSchema);
