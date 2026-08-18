const mongoose = require("mongoose");
const { createSchema } = require("./base");

/**
 * BiometricDevice — configuration for physical attendance devices (ZKTeco,
 * eSSL, iFace, etc.) that push punch data into the ERP. Devices are strictly
 * tenant-scoped (school + campus). The adapter layer (`biometric.service`)
 * keeps device protocol specifics out of the database — this model stores
 * only transport/authentication metadata plus generic protocol tags.
 */
const biometricDeviceSchema = createSchema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: "School", required: true, index: true },
  campusId: { type: mongoose.Schema.Types.ObjectId, ref: "Campus", required: true, index: true },

  deviceId: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  ipAddress: { type: String, trim: true, default: "" },
  port: { type: Number, default: 4370 }, // ZKTeco default TCP port
  location: { type: String, trim: true, default: "" },

  // Which adapter handles this device's payload format
  protocol: {
    type: String,
    enum: ["adms", "zkteco-tcp", "zkteco-http", "custom"],
    default: "adms",
  },

  // Device credential / shared secret — never returned by default.
  authToken: { type: String, trim: true, default: "", select: false },
  config: { type: mongoose.Schema.Types.Mixed, default: {} },

  isActive: { type: Boolean, default: true },
  lastSyncAt: { type: Date, default: null },
  lastPunchAt: { type: Date, default: null },
  lastError: { type: String, trim: true, default: "" },
});

// deviceId is unique within a school (not globally — two tenants may both use
// serial "1" for their first device).
biometricDeviceSchema.index({ schoolId: 1, deviceId: 1 }, { unique: true });
biometricDeviceSchema.index({ schoolId: 1, campusId: 1, isActive: 1 });

module.exports = mongoose.model("BiometricDevice", biometricDeviceSchema);
