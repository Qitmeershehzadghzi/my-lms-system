const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");

// Matches contentApi.js: { id, title, type, url, uploadedBy, classId, uploadedAt }
const contentSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: ["note", "paper", "book"], required: true },
    url: { type: String, required: true }, // Cloudinary file URL
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    isApproved: { type: Boolean, default: true }, // admin-panel approval workflow
  },
  { timestamps: true }
);

// Alias — contentApi expects `uploadedAt`
contentSchema.virtual("uploadedAt").get(function () {
  return this.createdAt;
});

contentSchema.plugin(idTransformPlugin);

module.exports = mongoose.model("Content", contentSchema);
