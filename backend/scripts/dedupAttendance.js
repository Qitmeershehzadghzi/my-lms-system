/**
 * One-off cleanup: guarantees a student/staff member has only ONE attendance
 * record per day.
 *
 * Why this exists: if two scans or saves land at the exact same moment, or the
 * unique index was never created because duplicate rows already existed, the
 * DB can hold several Attendance rows for the same (schoolId, campusId,
 * userId, date). This script keeps the earliest row per group, deletes the
 * rest, then builds the unique index.
 *
 * Run:  node scripts/dedupAttendance.js
 */
const mongoose = require("mongoose");
const env = require("../src/config/env");

const dedup = async (Model, groupFields, label) => {
  const groups = await Model.aggregate([
    {
      $group: {
        _id: groupFields.reduce((acc, f) => ({ ...acc, [f]: `$${f}` }), {}),
        ids: { $push: "$_id" },
        count: { $sum: 1 },
      },
    },
    { $match: { count: { $gt: 1 } } },
  ]);

  let removed = 0;
  for (const g of groups) {
    // ObjectIds sort chronologically — the smallest _id is the earliest row.
    const ids = [...g.ids].sort();
    const res = await Model.deleteMany({ _id: { $in: ids.slice(1) } });
    removed += res.deletedCount || 0;
  }

  console.log(`[${label}] ${groups.length} duplicate group(s) found, ${removed} duplicate row(s) removed`);
  return removed;
};

const run = async () => {
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 15000 });
  console.log(`Connected: ${mongoose.connection.host}`);

  const Attendance = require("../src/models/Attendance");
  const StaffAttendance = require("../src/models/StaffAttendance");

  await dedup(Attendance, ["schoolId", "campusId", "userId", "date"], "attendance");
  await dedup(StaffAttendance, ["schoolId", "campusId", "staffId", "date"], "staff-attendance");

  // Now that duplicates are gone the unique index can be built.
  await Promise.all([Attendance.syncIndexes(), StaffAttendance.syncIndexes()]);
  console.log("Unique per-day indexes ensured on attendances + staffattendances.");

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error("Dedup failed:", err);
  process.exit(1);
});
