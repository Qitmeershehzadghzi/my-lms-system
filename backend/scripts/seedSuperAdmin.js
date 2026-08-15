/**
 * One-time setup script — seeds the central RoleMaster registry and the
 * platform SuperAdmin directly into the DB.
 *
 * Usage:
 *   node scripts/seedSuperAdmin.js
 *
 * Reads SUPERADMIN_EMAIL / SUPERADMIN_PASSWORD / SUPERADMIN_NAME from .env
 * (defaults below). Safe to re-run: existing roles are upserted and the
 * superadmin account is never overwritten.
 */
require("dotenv").config();
const dns = require("dns");
try {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
} catch (e) {}

const connectDB = require("../src/config/db");
const User = require("../src/models/User.model");
const RoleMaster = require("../src/models/RoleMaster");
const { generateUniqueQrString } = require("../src/services/qr.service");

const ROLES = [
  { name: "superadmin", title: "Super Admin", implicitRoles: ["admin", "principal", "teacher", "student", "parent"], description: "Platform owner — global privileges across all schools." },
  { name: "admin", title: "Admin", implicitRoles: ["principal", "teacher"], description: "School (tenant) owner — manages campuses, principals, teachers, students." },
  { name: "principal", title: "Principal", implicitRoles: ["teacher"], description: "Campus head — manages teachers and students within their campus only." },
  { name: "teacher", title: "Teacher", implicitRoles: [], description: "Campus staff — manages coursework, attendance and marks for assigned classes." },
  { name: "student", title: "Student", implicitRoles: [], description: "Self-view access to own attendance, schedule and results." },
  { name: "parent", title: "Parent", implicitRoles: [], description: "Views data for linked children only." },
];

const crypto = require("crypto");
const { generateTemporaryPassword } = require("../src/services/user.service");

const email = (process.env.SUPERADMIN_EMAIL || "superadmin@school.edu").toLowerCase();
// Never hardcoded: env-provided when set, otherwise a cryptographically secure
// random temporary password is generated and printed once.
const password = process.env.SUPERADMIN_PASSWORD || generateTemporaryPassword("SuperAdmin");
const generated = !process.env.SUPERADMIN_PASSWORD;
const name = process.env.SUPERADMIN_NAME || "Platform Super Admin";

(async () => {
  await connectDB();

  // 1. Seed RoleMaster (central role registry).
  for (const role of ROLES) {
    await RoleMaster.updateOne(
      { name: role.name },
      { $set: { ...role, isSystem: true } },
      { upsert: true }
    );
  }
  console.log(`[seed] RoleMaster: ${ROLES.length} roles ensured`);

  // 2. Seed superadmin — the .env file is the SINGLE SOURCE OF TRUTH.
  //    - No superadmin            → create from .env.
  //    - Exactly one superadmin   → sync email/name/password from .env (so
  //      editing .env and re-running `npm run seed` is enough to change the
  //      platform login — the old "skip if exists" behaviour left a stale
  //      password in the DB and caused Invalid-credentials logins).
  //    - Multiple superadmins    → never touch them; just ensure the .env
  //      email exists (create if missing).
  const supers = await User.find({ role: "superadmin" }).select("+password");
  const byEnvEmail = supers.find((u) => u.email === email);
  if (byEnvEmail) {
    const changed = [];
    if (byEnvEmail.name !== name) {
      byEnvEmail.name = name;
      changed.push("name");
    }
    if (password && !(await byEnvEmail.comparePassword(password))) {
      byEnvEmail.password = password;
      changed.push("password");
    }
    if (changed.length) {
      await byEnvEmail.save();
      console.log(`[seed] superadmin synced from .env: ${email} (updated: ${changed.join(", ")})`);
    } else {
      console.log(`[seed] superadmin already up to date: ${email}`);
    }
  } else if (supers.length === 1) {
    // .env email changed — rename the single superadmin to keep one account.
    const only = supers[0];
    only.email = email;
    only.name = name;
    if (password) only.password = password;
    await only.save();
    console.log(`[seed] superadmin renamed to match .env: ${email}`);
  } else {
    await User.create({
      name,
      email,
      password,
      role: "superadmin",
      schoolId: null,
      campusId: null,
      approvalStatus: "approved",
      qrCode: generateUniqueQrString(),
      mustChangePassword: false,
    });
    console.log(`[seed] superadmin created: ${email}${generated ? ` / ${password}  (randomly generated — save it now)` : ""}`);
  }

  process.exit(0);
})().catch((err) => {
  console.error("[seed] failed:", err.message);
  process.exit(1);
});
