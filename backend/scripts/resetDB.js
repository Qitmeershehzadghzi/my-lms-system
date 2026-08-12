/**
 * Reset DB — drops the entire school_management database, then
 * re-seeds only the RoleMaster + SuperAdmin so you can test from scratch.
 *
 * Usage:  node scripts/resetDB.js
 *    or:  npm run reset-db   (after adding the script to package.json)
 */
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../src/config/db");

(async () => {
  try {
    await connectDB();
    console.log("⚠️  Dropping entire database...");
    await mongoose.connection.dropDatabase();
    console.log("✅  Database dropped — completely empty now.\n");

    // Re-seed roles + superadmin so you can log in
    const RoleMaster = require("../src/models/RoleMaster");
    const User = require("../src/models/User.model");

    const roles = [
      { name: "superadmin", label: "Super Admin", implicitRoles: ["admin", "principal", "teacher", "student", "parent"] },
      { name: "admin",      label: "Admin",       implicitRoles: ["principal", "teacher"] },
      { name: "principal",  label: "Principal",    implicitRoles: ["teacher"] },
      { name: "teacher",    label: "Teacher",      implicitRoles: [] },
      { name: "student",    label: "Student",      implicitRoles: [] },
      { name: "parent",     label: "Parent",       implicitRoles: [] },
    ];

    for (const r of roles) {
      await RoleMaster.findOneAndUpdate({ name: r.name }, r, { upsert: true });
    }
    console.log("✅  RoleMaster: 6 roles seeded");

    await User.create({
      name: process.env.SUPERADMIN_NAME || "Platform Super Admin",
      email: process.env.SUPERADMIN_EMAIL || "qetmeer.dev@gmail.com",
      password: process.env.SUPERADMIN_PASSWORD || "S@@dGh@zi2008",
      role: "superadmin",
      schoolId: null,
      campusId: null,
      approvalStatus: "approved",
      emailVerified: true,
    });
    console.log("✅  SuperAdmin created:", process.env.SUPERADMIN_EMAIL || "qetmeer.dev@gmail.com");

    console.log("\n🎉  Database is now 100% clean with only SuperAdmin ready.");
    console.log("    You can start fresh testing now!\n");
  } catch (err) {
    console.error("💥  Reset failed:", err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
})();
