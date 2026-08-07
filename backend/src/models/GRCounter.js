const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * GRCounter — atomic per-(school, campus) sequence used to generate GR numbers
 * without race conditions:
 *
 *   GR = <SchoolCode><CampusNo><Sequence>
 *   e.g. AK Academy (code "AK"), campus 1, first student → "AK101".
 *
 * Deleted users are never reused: the counter only ever increments.
 */
const grCounterSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true },
  sequence: { type: Number, default: 0 },
});

grCounterSchema.index({ schoolId: 1, campusId: 1 }, { unique: true });

module.exports = mongoose.model("GRCounter", grCounterSchema);
