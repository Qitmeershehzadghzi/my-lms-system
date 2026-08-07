/**
 * One-time migration — converts legacy GR numbers to the current COMPACT
 * format (per the plan):
 *
 *   Legacy dashed fixed-width:  AK-01-0001, AK-10-0100
 *   Current:                    AK101, AK10100
 *
 * The old dashed format is parsed directly. The even older ambiguous compact
 * format (AK4100) is re-derived using the KNOWN campus number from the user's
 * campusId (each user stores campusId, which is authoritative).
 *
 * Usage:
 *   node scripts/migrate-gr-numbers.js
 *
 * Safe to run repeatedly: users already in the current format are skipped.
 */
require("dotenv").config();
const connectDB = require("../src/config/db");
const User = require("../src/models/User.model");
const School = require("../src/models/School");
const Campus = require("../src/models/Campus");
const { convertLegacyGRNumber } = require("../src/services/user.service");

(async () => {
  await connectDB();

  const users = await User.find({ grNumber: { $exists: true, $ne: "" } });
  const schools = await School.find({}).lean();
  const campuses = await Campus.find({}).lean();
  const schoolMap = new Map(schools.map((s) => [s._id.toString(), s]));
  const campusMap = new Map(campuses.map((c) => [c._id.toString(), c]));

  let converted = 0;
  let skipped = 0;
  let failed = 0;

  for (const user of users) {
    if (!user.grNumber) {
      skipped += 1;
      continue;
    }
    if (!user.grNumber.includes("-") && /^[A-Z]{2,4}\d{3,}$/.test(user.grNumber.toUpperCase())) {
      skipped += 1; // already current compact format
      continue;
    }

    const school = user.schoolId ? schoolMap.get(user.schoolId.toString()) : null;
    const campus = user.campusId ? campusMap.get(user.campusId.toString()) : null;
    if (!school || !campus) {
      console.log(`[migrate] SKIP ${user.email} — missing school/campus (${user.grNumber})`);
      failed += 1;
      continue;
    }

    const next = convertLegacyGRNumber(user.grNumber, school.code, campus.campusNo);
    if (!next) {
      console.log(`[migrate] SKIP ${user.email} — unparseable (${user.grNumber})`);
      failed += 1;
      continue;
    }

    const clash = await User.findOne({ grNumber: next, _id: { $ne: user._id } });
    if (clash) {
      console.log(`[migrate] CLASH ${user.grNumber} → ${next} collides with ${clash.email}`);
      failed += 1;
      continue;
    }

    user.grNumber = next;
    await user.save();
    converted += 1;
    console.log(`[migrate] ${user.email}: ${user.grNumber}`);
  }

  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`[migrate] converted: ${converted}, skipped: ${skipped}, failed: ${failed}`);
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  console.error("[migrate] failed:", err.message);
  process.exit(1);
});
