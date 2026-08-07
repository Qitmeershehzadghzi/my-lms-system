require("dotenv").config();
const connectDB = require("../src/config/db");
const User = require("../src/models/User.model");
const bcrypt = require("bcryptjs");
(async () => {
  await connectDB();
  const list = await User.find({ role: "superadmin" }).select("+password +approvalStatus +emailVerified");
  const out = [];
  if (!list.length) { out.push("NO superadmin in DB"); }
  for (const u of list) {
    const match = await bcrypt.compare(process.env.SUPERADMIN_PASSWORD || "", u.password);
    out.push(JSON.stringify({ email: u.email, approvalStatus: u.approvalStatus, emailVerified: u.emailVerified, isActive: u.isActive, passwordMatchesEnv: match }));
  }
  require("fs").writeFileSync("scripts/_diag_out.txt", out.join("\n"));
  process.exit(0);
})().catch((e) => { require("fs").writeFileSync("scripts/_diag_out.txt", "DIAG ERROR: " + e.message); process.exit(1); });
