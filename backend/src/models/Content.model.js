const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");

// Matches contentApi.js: { id, title, type, url, uploadedBy, classId, uploadedAt, approval, sizeKb }
const contentSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: ["notes", "paper", "book"], required: true },
    url: { type: String, default: "" }, // Cloudinary file URL (or blank for metadata-only adds)
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    uploadedByName: { type: String, trim: true, default: "" }, // display name for admin table
    approval: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending", // admin-panel tri-state approval workflow
    },
    sizeKb: { type: Number, default: 0 }, // admin-panel file-size column
  },
  { timestamps: true }
);

// Alias — contentApi expects `uploadedAt`
contentSchema.virtual("uploadedAt").get(function () {
  return this.createdAt;
});

contentSchema.plugin(idTransformPlugin);

module.exports = mongoose.model("Content", contentSchema);
