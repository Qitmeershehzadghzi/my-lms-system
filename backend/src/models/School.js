const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * School — a tenant. The `code` is a short unique prefix (e.g. "AK" for
 * "AK Academy") used to build GR numbers for every user in the school:
 *   GR = <SchoolCode><CampusNo><Sequence>
 */
const schoolSchema = createSchema({
  name: { type: String, required: true, trim: true },
  // 2-letter institution code (auto-generated, globally unique).
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  address: { type: String, trim: true, default: "" },
  city: { type: String, trim: true, default: "" },
  contactEmail: { type: String, trim: true, lowercase: true },
  contactPhone: { type: String, trim: true },
  tagline: { type: String, default: "" },
  logoUrl: { type: String, default: "" },
  isActive: { type: Boolean, default: true },
});

module.exports = mongoose.model("School", schoolSchema);
