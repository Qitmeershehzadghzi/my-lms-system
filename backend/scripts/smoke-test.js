/**
 * Smoke test — boots the real Express app against MongoDB (a dedicated
 * `school_smoke_test` DB, dropped afterwards) and exercises the complete
 * User/Role module flow:
 *
 *   SuperAdmin → Admin register + OTP verify + approval → School + Campus →
 *   Principal (GR, force password change) → Student (GR) → Parent → Teacher →
 *   role guards, campus isolation, principal/teacher management, ID cards.
 *
 * Usage: npm run smoke
 */
require("dotenv").config();
const mongoose = require("mongoose");

const TEST_DB = "school_smoke_test";
process.env.MONGO_URI = `mongodb://localhost:27017/${TEST_DB}`;
process.env.JWT_SECRET = "smoke_test_secret";
process.env.PORT = "0"; // let the server pick a free port
process.env.AUTH_RATE_LIMIT = "1000"; // the suite performs many logins in one run

const PASS = [];
const FAIL = [];
const check = (name, ok, extra = "") => {
  if (ok) PASS.push(name);
  else FAIL.push(`${name}${extra ? ` — ${extra}` : ""}`);
  console.log(`${ok ? "✅" : "❌"} ${name}${extra ? ` (${extra})` : ""}`);
};

(async () => {
  // Start from a clean slate.
  const connectDB = require("../src/config/db");
  await connectDB();
  await mongoose.connection.dropDatabase();

  const User = require("../src/models/User.model");
  const app = require("../src/app");
  const server = app.listen(0);

  const port = server.address().port;
  const base = `http://127.0.0.1:${port}/api`;
  const call = async (path, { method = "GET", token, body } = {}) => {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    return res.json();
  };

  // Logs in and, when the account has a temporary password, changes it first,
  // returning a token that passes the mustChangePassword gate.
  const loginAndReady = async ({ identifier, password, role }) => {
    const login = await call("/auth/login", { method: "POST", body: { identifier, password, role } });
    let token = login.data?.accessToken;
    if (login.success && login.data?.user?.mustChangePassword && token) {
      const newPw = `New${identifier.replace(/[^a-zA-Z0-9]/g, "")}9`;
      const cp = await call("/auth/change-password", {
        method: "POST",
        token,
        body: { currentPassword: password, newPassword: newPw },
      });
      token = cp.data?.accessToken || token;
    }
    return { login, token };
  };

  try {
    // 0. Health check
    const health = await fetch(`http://127.0.0.1:${port}/health`).then((r) => r.json());
    check("GET /health returns success", health.success === true);

    // 1. Seed superadmin
    await User.create({
      name: "Platform Super Admin",
      email: "superadmin@school.edu",
      password: "SuperAdmin@123",
      role: "superadmin",
      schoolId: null,
      campusId: null,
      approvalStatus: "approved",
      emailVerified: true,
    });
    console.log("🌱 superadmin seeded");

    // 2. Superadmin login (Title Case role — normalization)
    const superLogin = await call("/auth/login", {
      method: "POST",
      body: { identifier: "superadmin@school.edu", password: "SuperAdmin@123", role: "Super Admin" },
    });
    check("POST /auth/login (superadmin)", superLogin.success && superLogin.data?.user?.role === "superadmin");
    const superToken = superLogin.data?.accessToken;

    // 3. Admin registration → OTP (devOtp) → verify → pending login
    const reg = await call("/auth/register", {
      method: "POST",
      body: { name: "Ali Khan", email: "admin@school.edu", password: "AdminPass123" },
    });
    check("POST /auth/register (admin → pending)", reg.success && reg.data?.status === "pending");
    const devOtp = reg.data?.devOtp;
    check("Register returns dev OTP (non-prod)", typeof devOtp === "string" && devOtp.length === 6, devOtp);

    // Pending + unverified cannot log in
    const unverified = await call("/auth/login", {
      method: "POST",
      body: { identifier: "admin@school.edu", password: "AdminPass123", role: "admin" },
    });
    check("Unverified admin login blocked", unverified.success === false && String(unverified.message).includes("verify"));

    const wrongOtp = await call("/auth/verify-otp", { method: "POST", body: { email: "admin@school.edu", otp: "000000" } });
    check("Wrong OTP rejected (401)", wrongOtp.success === false);

    const verify = await call("/auth/verify-otp", { method: "POST", body: { email: "admin@school.edu", otp: devOtp } });
    check("POST /auth/verify-otp", verify.success && verify.data?.emailVerified === true, verify.message);

    // 4. Verified pending admin can log in → pending screen only
    const pendingLogin = await call("/auth/login", {
      method: "POST",
      body: { identifier: "admin@school.edu", password: "AdminPass123", role: "admin" },
    });
    check("Verified pending admin logs in with pending flag", pendingLogin.success && pendingLogin.data?.pending === true && pendingLogin.data?.user?.approvalStatus === "pending");
    const pendingToken = pendingLogin.data?.accessToken;
    const blocked = await call("/schools", { token: pendingToken });
    check("Pending admin blocked from APIs (403)", blocked.success === false && blocked.message.toLowerCase().includes("pending"));

    // 5. Superadmin reviews + approves
    const pend = await call("/admin/pending-approvals", { token: superToken });
    check("GET /admin/pending-approvals lists admin", pend.success && pend.data?.length === 1);
    const approve = await call("/admin/approve", { method: "POST", token: superToken, body: { userId: pend.data[0].id } });
    check("POST /admin/approve", approve.success && approve.data?.approvalStatus === "approved");

    // 6. Approved admin logs in + SUBMITS a school request (superadmin approves)
    const adminLogin = await call("/auth/login", {
      method: "POST",
      body: { identifier: "admin@school.edu", password: "AdminPass123", role: "Admin" },
    });
    check("POST /auth/login (approved admin)", adminLogin.success && adminLogin.data?.pending === false, adminLogin.message);
    // Admins cannot create a school directly — they submit a request.
    const blockedDirect = await call("/schools", {
      method: "POST",
      token: adminLogin.data?.accessToken,
      body: { name: "Smoke Test Academy", city: "Lahore" },
    });
    check("Admin direct school creation blocked (403)", blockedDirect.success === false);
    const reqRes = await call("/school-requests", {
      method: "POST",
      token: adminLogin.data?.accessToken,
      body: { schoolName: "Smoke Test Academy", city: "Lahore", contactEmail: "admin@school.edu" },
    });
    check("POST /school-requests (pending)", reqRes.success && reqRes.data?.status === "pending", reqRes.message);
    const dupReq = await call("/school-requests", {
      method: "POST",
      token: adminLogin.data?.accessToken,
      body: { schoolName: "Smoke Test Academy", city: "Lahore" },
    });
    check("Duplicate pending request blocked (409)", dupReq.success === false && String(dupReq.message).toLowerCase().includes("awaiting approval"));
    const mineReq = await call("/school-requests/mine", { token: adminLogin.data?.accessToken });
    check("GET /school-requests/mine shows pending", mineReq.success && mineReq.data?.status === "pending");

    // 7. Superadmin approves → school + first campus created automatically
    const reqList = await call("/school-requests", { token: superToken });
    const reqRow = (reqList.data || []).find((r) => r.schoolName === "Smoke Test Academy");
    check("GET /school-requests lists pending request", !!reqRow);
    const approveSchool = await call(`/school-requests/${reqRow.id}/approve`, {
      method: "POST",
      token: superToken,
      body: {},
    });
    check("POST /school-requests/:id/approve creates school", approveSchool.success && !!approveSchool.data?.school?.code, approveSchool.message);
    const code = approveSchool.data?.school?.code;
    const schoolId = approveSchool.data?.school?.id;
    check("School code is 2-letter (AI/fallback)", /^[A-Z]{2}\d*$/.test(code), code);

    // Admin re-login → tokens now carry schoolId + campusId.
    const adminLogin2 = await call("/auth/login", {
      method: "POST",
      body: { identifier: "admin@school.edu", password: "AdminPass123", role: "Admin" },
    });
    check("Admin re-login gets schoolId", adminLogin2.success && adminLogin2.data?.user?.schoolId === schoolId, adminLogin2.message);
    const adminToken = adminLogin2.data?.accessToken;

    // 8. Campus 2 (still the same school-scoped flow)
    const campus2 = await call(`/schools/${schoolId}/campuses`, {
      method: "POST",
      token: adminToken,
      body: { name: "North Campus", location: "Model Town" },
    });
    check("POST /schools/:id/campuses (campusNo=2)", campus2.success && campus2.data?.campusNo === 2, campus2.message);
    const campus1Id = approveSchool.data?.campus?.id;

    // 8. Principal creation — compact GR, ID card, default password
    const principalRes = await call(`/schools/${schoolId}/principals`, {
      method: "POST",
      token: adminToken,
      body: { name: "Ms. Fatima", email: "principal@school.edu", campusId: campus1Id, password: "Principal@123" },
    });
    check("POST /schools/:id/principals (GR)", principalRes.success && principalRes.data?.grNumber === `${code}101`, principalRes.data?.grNumber);
    check("Principal gets ID-card data", principalRes.success && principalRes.data?.idCard?.grNumber === `${code}101`);
    const principalId = principalRes.data?.id;

    // 9. Principal login via GR → must change password first (gate)
    const p1 = await loginAndReady({ identifier: `${code}101`, password: "Principal@123", role: "principal" });
    check("POST /auth/login (principal by GR)", p1.login.success, p1.login.message);
    check("Temp password forces change → new token works", p1.token ? true : false);
    const principalToken = p1.token;
    const me = await call("/auth/me", { token: principalToken });
    check("Principal /auth/me has campus", me.success && me.data?.campus?.campusNo === 1);

    // 10. Principal creates students → GR per campus sequence
    const s1 = await call(`/campuses/${campus1Id}/students`, {
      method: "POST",
      token: principalToken,
      body: { name: "Ayesha Ali", email: "ayesha@student.edu", guardian: "Ali Khan", parentEmail: "ali.khan@parent.edu" },
    });
    check("POST /campuses/:id/students (student 1)", s1.success && s1.data?.grNumber === `${code}102`, s1.data?.grNumber);
    const student1Id = s1.data?.id;

    const s2 = await call(`/campuses/${campus1Id}/students`, {
      method: "POST",
      token: principalToken,
      body: { name: "Bilal Ahmed", email: "bilal@student.edu" },
    });
    check("GR #2 increments", s2.success && s2.data?.grNumber === `${code}103`, s2.data?.grNumber);

    // 11. Principal blocked from other campus
    const deniedCampus = await call(`/campuses/${campus2.data?.id}/students`, {
      method: "POST",
      token: principalToken,
      body: { name: "Hack", email: "hack@student.edu" },
    });
    check("Principal blocked from other campus (403)", deniedCampus.success === false);

    // 12. Student login via GR → change password → self-view only
    const st = await loginAndReady({ identifier: s1.data?.grNumber, password: s1.data?.tempPassword, role: "student" });
    check("POST /auth/login (student by GR)", st.login.success, st.login.message);
    const studentToken = st.token;
    const ownView = await call(`/students/${student1Id}`, { token: studentToken });
    const leak = await call(`/students/${s2.data?.id}`, { token: studentToken });
    check("Student reads own profile", ownView.success === true);
    check("Student blocked from other student (403)", leak.success === false);

    // 13. Parent login (email) → change password → children
    const pa = await loginAndReady({ identifier: "ali.khan@parent.edu", password: s1.data?.parent?.tempPassword, role: "parent" });
    check("POST /auth/login (parent by email)", pa.login.success, pa.login.message);
    const parentToken = pa.token;
    const children = await call(`/parents/${pa.login.data?.user?.id}/children`, { token: parentToken });
    check("GET /parents/:id/children", children.success && children.data?.some((c) => c.id === student1Id));

    // 14. Teacher creation + login via GR
    const teacherRes = await call(`/campuses/${campus1Id}/teachers`, {
      method: "POST",
      token: principalToken,
      body: { name: "Sir Ahmed", email: "ahmed@teacher.edu", subject: "Mathematics" },
    });
    check("POST /campuses/:id/teachers (GR)", teacherRes.success && teacherRes.data?.grNumber === `${code}104`, teacherRes.data?.grNumber);
    const teacherId = teacherRes.data?.id;
    const teacherLogin = await loginAndReady({ identifier: "ahmed@teacher.edu", password: teacherRes.data?.tempPassword, role: "teacher" });
    check("POST /auth/login (teacher)", teacherLogin.login.success, teacherLogin.login.message);

    // 15. Admin lists students (school-wide) + role guard
    const allStudents = await call("/students", { token: adminToken });
    check("GET /students (admin sees all)", allStudents.success && allStudents.data?.length === 2);
    const denied = await call("/teachers", { method: "POST", token: studentToken, body: { name: "Hack", email: "h2@x.com" } });
    check("Role guard blocks student (403)", denied.success === false);

    // 16. Principal management module
    const pList = await call("/principals", { token: adminToken });
    check("GET /principals (list)", pList.success && pList.data?.length === 1 && pList.data[0]?.campus?.campusNo === 1);
    const pDetail = await call(`/principals/${principalId}`, { token: adminToken });
    check("GET /principals/:id (campus assignment)", pDetail.success && pDetail.data?.campus?.id === campus1Id);
    const pUpdate = await call(`/principals/${principalId}`, { method: "PUT", token: adminToken, body: { designation: "Senior Principal" } });
    check("PUT /principals/:id (update)", pUpdate.success && pUpdate.data?.designation === "Senior Principal");
    const pSuspend = await call(`/principals/${principalId}/status`, { method: "PUT", token: adminToken, body: { status: "inactive" } });
    check("PUT /principals/:id/status (suspend)", pSuspend.success && pSuspend.data?.isActive === false);
    const revoked = await call("/students", { token: principalToken });
    check("Suspended principal's token revoked immediately (403)", revoked.success === false && String(revoked.message).toLowerCase().includes("suspend"));
    await call(`/principals/${principalId}/status`, { method: "PUT", token: adminToken, body: { status: "active" } });
    const pCard = await call(`/principals/${principalId}/id-card`, { token: adminToken });
    check("GET /principals/:id/id-card", pCard.success && pCard.data?.grNumber === `${code}101` && pCard.data?.campus?.campusNo === 1);

    // 17. Teacher management: status + id-card
    const tSuspend = await call(`/teachers/${teacherId}/status`, { method: "PUT", token: adminToken, body: { status: "inactive" } });
    check("PUT /teachers/:id/status (suspend)", tSuspend.success && tSuspend.data?.isActive === false);
    await call(`/teachers/${teacherId}/status`, { method: "PUT", token: adminToken, body: { status: "active" } });
    const tCard = await call(`/teachers/${teacherId}/id-card`, { token: adminToken });
    check("GET /teachers/:id/id-card", tCard.success && tCard.data?.grNumber === `${code}104`);

    // 18. getMe returns school + campus
    const me2 = await call("/auth/me", { token: adminToken });
    check("GET /auth/me (school + campus)", me2.success && me2.data?.school?.code === code && me2.data?.campus?.campusNo === 1);

    // 19. Principal listing is campus-scoped
    const pList2 = await call("/students", { token: principalToken });
    check("Principal sees only own campus students", pList2.success && pList2.data?.length === 2);

    // 20. Dashboard APIs — all six roles (run before the reset-password below,
    // which revokes the principal's token via the DB-backed gate).
    const dashSuper = await call("/dashboard", { token: superToken });
    check("SuperAdmin dashboard counts", dashSuper.success && dashSuper.data?.counts?.totalSchools === 1 && dashSuper.data?.counts?.pendingAdmins === 0, dashSuper.message);
    const dashAdmin = await call("/dashboard", { token: adminToken });
    check("Admin dashboard counts", dashAdmin.success && dashAdmin.data?.counts?.totalCampuses === 2 && dashAdmin.data?.counts?.totalPrincipals === 1 && dashAdmin.data?.counts?.totalStudents === 2, JSON.stringify(dashAdmin.data?.counts));
    const dashPrincipal = await call("/dashboard", { token: principalToken });
    check("Principal dashboard counts", dashPrincipal.success && dashPrincipal.data?.counts?.totalTeachers === 1 && dashPrincipal.data?.counts?.totalStudents === 2, JSON.stringify(dashPrincipal.data?.counts));
    const dashStudent = await call("/dashboard", { token: studentToken });
    check("Student dashboard (modules placeholder)", dashStudent.success && dashStudent.data?.modules?.attendance?.available === false);
    const dashParent = await call("/dashboard", { token: parentToken });
    check("Parent dashboard children count", dashParent.success && dashParent.data?.counts?.children === 1, dashParent.message);

    // 21. Reset-password LAST — it re-enables mustChangePassword (revokes the
    // current token via the DB-backed gate) and returns a secure temp password.
    const pReset = await call(`/principals/${principalId}/reset-password`, { method: "PUT", token: adminToken, body: {} });
    check("PUT /principals/:id/reset-password (secure temp)", pReset.success && pReset.data?.mustChangePassword === true && String(pReset.data?.tempPassword).length >= 8, pReset.data?.tempPassword);
    check("Temp password contains a symbol", /[!@#$%^&*()\-_=+?]/.test(String(pReset.data?.tempPassword)));
    const pGate = await call("/students", { token: principalToken });
    check("Reset password revokes old principal token (403)", pGate.success === false && String(pGate.message).toLowerCase().includes("temporary password"));

    // 22. Validation: weak password rejected
    const weakPw = await call("/auth/register", { method: "POST", body: { name: "Bad", email: "bad@x.com", password: "123" } });
    check("Weak password rejected (Joi)", weakPw.success === false);

    // 23. Refresh-token rotation — old refresh token dies, new pair works
    const refresh1 = await call("/auth/refresh", { method: "POST", body: { refreshToken: adminLogin2.data?.refreshToken } });
    check("POST /auth/refresh rotates token", refresh1.success && !!refresh1.data?.accessToken && !!refresh1.data?.refreshToken, refresh1.message);
    const reusedOld = await call("/auth/refresh", { method: "POST", body: { refreshToken: adminLogin2.data?.refreshToken } });
    check("Rotated refresh token cannot be reused (401)", reusedOld.success === false);
    const dashWithFresh = await call("/dashboard", { token: refresh1.data?.accessToken });
    check("Fresh access token works after refresh", dashWithFresh.success === true);

    // 24. Logout revokes the refresh token
    const logoutRes = await call("/auth/logout", { method: "POST", body: { refreshToken: refresh1.data?.refreshToken } });
    check("POST /auth/logout", logoutRes.success === true);
    const afterLogout = await call("/auth/refresh", { method: "POST", body: { refreshToken: refresh1.data?.refreshToken } });
    check("Refresh token revoked after logout (401)", afterLogout.success === false);

    // 25. Forgot / reset password (parent account — OTP single-use)
    const forgot = await call("/auth/forgot-password", { method: "POST", body: { email: "ali.khan@parent.edu" } });
    check("POST /auth/forgot-password returns reset OTP (dev)", forgot.success && typeof forgot.data?.devOtp === "string" && forgot.data?.devOtp.length === 6, forgot.message);
    const wrongResetOtp = await call("/auth/reset-password", { method: "POST", body: { email: "ali.khan@parent.edu", otp: "000000", newPassword: "FreshParent99" } });
    check("Wrong reset OTP rejected (401)", wrongResetOtp.success === false);
    const resetOk = await call("/auth/reset-password", { method: "POST", body: { email: "ali.khan@parent.edu", otp: forgot.data?.devOtp, newPassword: "FreshParent99" } });
    check("POST /auth/reset-password (new tokens)", resetOk.success && !!resetOk.data?.accessToken, resetOk.message);
    const parentRelogin = await call("/auth/login", { method: "POST", body: { identifier: "ali.khan@parent.edu", password: "FreshParent99", role: "parent" } });
    check("Login with new password after reset", parentRelogin.success === true);
    const reuseOtp = await call("/auth/reset-password", { method: "POST", body: { email: "ali.khan@parent.edu", otp: forgot.data?.devOtp, newPassword: "FreshParent88" } });
    check("Reset OTP is single-use (reuse rejected)", reuseOtp.success === false);

    // 26. Student + parent ID cards (ownership enforced)
    const sCard = await call(`/students/${student1Id}/id-card`, { token: adminToken });
    check("GET /students/:id/id-card", sCard.success && sCard.data?.grNumber === `${code}102` && sCard.data?.school?.code === code);
    const parentCard = await call(`/parents/${pa.login.data?.user?.id}/id-card`, { token: adminToken });
    check("GET /parents/:id/id-card", parentCard.success && parentCard.data?.role === "parent" && parentCard.data?.school?.code === code);
    const otherParentCard = await call(`/parents/${pa.login.data?.user?.id}/id-card`, { token: studentToken });
    check("Student blocked from other's parent card (403)", otherParentCard.success === false);

    // 27. Soft delete — student gone from lists and cannot log in
    const delS2 = await call(`/students/${s2.data?.id}`, { method: "DELETE", token: adminToken });
    check("DELETE /students/:id (soft delete)", delS2.success === true, delS2.message);
    const delLogin = await call("/auth/login", { method: "POST", body: { identifier: s2.data?.grNumber, password: s2.data?.tempPassword, role: "student" } });
    check("Soft-deleted student cannot log in (401)", delLogin.success === false, delLogin.message);
    const listAfterDelete = await call("/students", { token: adminToken });
    check("Soft-deleted student hidden from lists", listAfterDelete.success && !listAfterDelete.data?.some((s) => s.id === s2.data?.id));

    console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`SMOKE TEST: ${PASS.length} passed, ${FAIL.length} failed`);
    if (FAIL.length) console.log("Failed:\n  " + FAIL.join("\n  "));
  } catch (err) {
    console.error("💥 Smoke test crashed:", err);
    FAIL.push(`crash: ${err.message}`);
  } finally {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
    server.close();
  }
  process.exit(FAIL.length ? 1 : 0);
})();
