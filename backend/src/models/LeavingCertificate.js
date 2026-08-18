const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * LeavingCertificate — digital School Leaving Certificate (SLC) / Character
 * Certificate records. Each record carries a unique certificate number and a
 * cryptographic hash so the public verification endpoint can prove genuineness
 * without exposing internal data. The clearance snapshot captures the state at
 * issuance (fee dues + unreturned books) for later dispute resolution.
 */
const leavingCertificateSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

  // Certificate identity
  certificateType: {
    type: String,
    enum: ["leaving", "character"],
    default: "leaving",
  },
  certificateNumber: { type: String, required: true, unique: true, trim: true },
  certificateHash: { type: String, required: true, unique: true, index: true },

  // Student snapshot at issuance (immutable once created)
  admissionNumber: { type: String, trim: true, default: "" },
  admissionDate: { type: Date, default: null },
  leavingDate: { type: Date, required: true },
  className: { type: String, trim: true, default: "" },
  reasonForLeaving: { type: String, required: true, trim: true },
  conduct: { type: String, trim: true, default: "Good" },

  // Clearance snapshot taken before issuance
  clearance: {
    wasClear: { type: Boolean, default: false },
    feeDue: { type: Number, default: 0 },
    booksPending: { type: Number, default: 0 },
  },

  // Verification
  verificationStatus: {
    type: String,
    enum: ["verified", "unverified"],
    default: "unverified",
  },
  verifiedAt: { type: Date, default: null },

  // Generated PDF reference (empty = generated on demand from stored data)
  pdfUrl: { type: String, trim: true, default: "" },

  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
});

// Tenant-scoped querying for lists + uniqueness for hashes.
leavingCertificateSchema.index({ schoolId: 1, studentId: 1, createdAt: -1 });
leavingCertificateSchema.index({ schoolId: 1, certificateNumber: 1 });

module.exports = mongoose.model("LeavingCertificate", leavingCertificateSchema);
