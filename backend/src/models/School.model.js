const mongoose = require("mongoose");
const idTransformPlugin = require("../utils/idTransformPlugin");

// Matches admin-panel schoolApi.js contract: id, name, city, students, teachers, status, joinedAt
const schoolSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    tagline: { type: String, trim: true, default: "Knowledge · Growth · Excellence" }, // admin-panel InstituteProfileCard
    city: { type: String, trim: true },
    address: { type: String, trim: true },
    contactEmail: { type: String, trim: true },
    contactPhone: { type: String, trim: true },
    logoUrl: { type: String, default: "" },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true }
);

// Virtual counts — admin-panel schoolApi expects `students` / `teachers` counts on the school object
schemaAddCounts(schoolSchema);

function schemaAddCounts(schema) {
  schema.virtual("joinedAt").get(function () {
    return this.createdAt;
  });
}

// Admin-panel InstituteProfileCard form uses `email` / `phone` field names
schoolSchema.virtual("email").get(function () {
  return this.contactEmail;
});
schoolSchema.virtual("phone").get(function () {
  return this.contactPhone;
});

schoolSchema.plugin(idTransformPlugin);

module.exports = mongoose.model("School", schoolSchema);
