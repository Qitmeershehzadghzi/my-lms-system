const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * SchoolRequest — an admin's school-creation request awaiting superadmin
 * approval.
 *
 * Flow (per the plan):
 *   Admin submits the school details  → status "pending"
 *   Superadmin approves              → the School + first Campus are created
 *                                      automatically and linked to the admin,
 *                                      status → "approved", schoolId set
 *   Superadmin rejects               → status → "rejected" (reason optional)
 *   Superadmin creating a school directly (POST /schools, /auth/register-school)
 *   never touches this model — those are created approved immediately.
 *
 * Only ONE open (pending) request is allowed per admin.
 */
const schoolRequestSchema = createSchema({
  schoolName: { type: String, required: true, trim: true },
  city: { type: String, trim: true, default: "" },
  address: { type: String, trim: true, default: "" },
  contactEmail: { type: String, trim: true, lowercase: true },
  contactPhone: { type: String, trim: true, default: "" },
  tagline: { type: String, default: "" },
  requestedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
    index: true,
  },
  decidedAt: { type: Date, default: null },
  decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  rejectReason: { type: String, default: "" },
  // Set when approved — the School that was created from this request.
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", default: null },
});

// An admin can have at most one pending request.
schoolRequestSchema.index({ requestedBy: 1, status: 1 });

module.exports = mongoose.model("SchoolRequest", schoolRequestSchema);
