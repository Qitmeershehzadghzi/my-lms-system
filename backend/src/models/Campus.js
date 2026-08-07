const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * Campus — a branch of a School (tenant). Each campus has a numeric id
 * (`campusNo`) that is unique within its school and is embedded in every GR
 * number: GR = <SchoolCode><CampusNo><Sequence>.
 *
 * Each campus has exactly one Principal (enforced by the API).
 */
const campusSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  name: { type: String, required: true, trim: true },
  location: { type: String, trim: true, default: "" },
  // 1..N per school (auto-assigned on creation).
  campusNo: { type: Number, required: true },
  isActive: { type: Boolean, default: true },
});

campusSchema.index({ schoolId: 1, campusNo: 1 }, { unique: true });

module.exports = mongoose.model("Campus", campusSchema);
