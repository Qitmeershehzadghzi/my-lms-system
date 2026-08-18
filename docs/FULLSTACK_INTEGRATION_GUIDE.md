# Full-Stack Integration Guide — Making the UI "Live"

This guide documents the integration work that connects the three portals
(Frontend, Admin Panel, Super Admin Panel) to the Express/Mongoose backend,
the **gaps that were closed**, and a step-by-step **end-to-end handshake** so
you can verify a form submission in one portal reflects in the database and
in another portal.

---

## 1. Architecture recap (multi-tenant)

```
School ── Campus 1 ── Students / Teachers / Principal / Parents
        └ Campus 2 ── ...
```

- Every document carries `schoolId` + `campusId`.
- The `tenant` middleware injects `req.tenantFilter` from the verified JWT
  (`{ schoolId }`, plus `campusId` for principals/teachers).
  Superadmins use the `X-Tenant-School-Id` header (or `?schoolId=`) to act
  on behalf of a school — otherwise they see the whole platform.
- A user with no school is guarded with an impossible filter
  (`{ _id: null }`) — **no cross-tenant data leak**.
- Roles are stored lowercase (`admin`, `principal`, `teacher`, `student`,
  `parent`, `superadmin`); the panels send Title Case labels
  (`"Super Admin"`, `"Admin"`…) and `utils/normalizeRole.js` normalizes both
  directions.

Every portal talks to the same API through an axios client
(`src/services/apiClient.js`) that:
1. injects `Authorization: Bearer <accessToken>`,
2. injects `X-Tenant-School-Id` when an `active_school` is selected
   (admin/superadmin portals),
3. normalizes every response to `{ success, data, message }`,
4. auto-rotates the refresh token on 401.

---

## 2. Gap analysis — what was missing vs. what was added

### 2.1 Backend endpoints that existed in the service files but had NO route

| Module | Missing endpoint(s) | Files changed |
|---|---|---|
| Attendance (admin panel analytics) | `GET /attendance/dashboard-stats`, `GET /attendance/weekly-trend?days=`, `GET /attendance/class-comparison`, `GET /attendance/status-breakdown`, `GET /attendance/recent-activity` | `attendance.controller.js`, `attendance.routes.js` |
| Attendance (portal per-user) | `GET /attendance/for-user/:userId` | `attendance.controller.js`, `attendance.routes.js` |
| Exams | `PUT /exams/:id/publish`, `GET /exams/results/for-class`, `GET /exams/results/for-student/:studentId`, `PUT /exams/results/:id` | `exam.controller.js`, `exam.routes.js`, `models/Exam.js` (added `published`) |
| Content | `PUT /content/:id`, `PUT /content/:id/approval` | `content.controller.js`, `content.routes.js`, `models/Content.js` (added `approval`) |
| Settings | `GET/PUT /settings/profile`, `GET/POST /settings/admins`, `DELETE /settings/admins/:id`, `GET /settings/academic-years`, `PUT /settings/academic-years/:id/set-current` | `settings.controller.js`, `settings.routes.js` |

### 2.2 Frontend service files that were out of sync with the backend

| File | Problem | Fix |
|---|---|---|
| `superadmin/src/services/feeApi.js` | Stale legacy contract (`/fees/records`, `/fees/:id/record-payment`, `/fees/due`, `/fees/collection-trend`) — the superadmin Fee pages call the **new** functions (`getFeeStructures`, `getCollections`, `getDueReports`, `collectFee`…) which did not exist → runtime crash | Rewrote to the new fee module contract (identical to admin panel) |
| `adminpanel/src/services/staffApi.js` + `superadmin/src/services/staffApi.js` | `setLeaveStatus` called `PUT /staff/leave/:id` but the backend route is `PUT /staff/leave/:id/status` → 404 | URL corrected |
| `adminpanel/src/services/settingsApi.js` + `superadmin/src/services/settingsApi.js` | `Settings.jsx` calls `settingsApi.getSettings()` / `updateSettings()` which were missing → `not a function` crash | Added `getSettings` (GET `/settings`) + `updateSettings` (PUT `/settings`) |

### 2.3 Verified as already wired (no change needed)

`/students`, `/teachers`, `/parents`, `/classes`, `/timetable`, `/notices`,
`/homework`, `/lesson-plans`, `/messages`, `/weak-topics`, `/books`,
`/expenses`, `/payroll`, `/finance`, `/fees/*` (incl. the 3-part challan
engine), `/idcard`, `/dashboard`, `/schools`, `/principals`, `/admin`,
`/school-requests` — all service calls map 1:1 to backend routes.

---

## 3. End-to-end handshake — test procedure

> Assumes: MongoDB running, backend on `http://localhost:5000`, portals on
> their Vite dev ports, `VITE_API_BASE_URL` set (defaults to
> `http://localhost:5000/api`). Seeded superadmin:
> `npm run seed` → `superadmin@example.com` / `123`.

### 3.1 Register the school + campus + principal

1. **Super Admin** → Admin Panel (`adminpanel`, port 5174) → create a school
   (`POST /api/schools`). Response returns `{ school, campus, accessToken }`.
2. Admin Panel → **Manage Principals** → create a principal
   (`POST /api/principals`). Note the temporary password returned.
3. Log out, log in as the principal. Principal is now scoped to their campus.

### 3.2 Student portal round-trip (the "handshake")

| Step | Portal | Action → API | DB effect | Verify in |
|---|---|---|---|---|
| 1 | Admin Panel | **Manage Students** → add student (`POST /api/students`) | `users` row created; GR generated per school+campus counter | Admin Panel student list refreshes; **Student Portal** login works with the temp password |
| 2 | Admin Panel | **Manage Classes** → assign class to student (`PUT /api/students/:id`) | `user.classId` updated | Student Portal "My Class / Dashboard" shows the new class |
| 3 | Teacher (Frontend) | **Mark Attendance** → pick class + date, save (`POST /api/attendance/batch`) | `attendances` rows for that date | Admin Panel **Attendance Reports** (`GET /api/attendance/reports`) shows them; dashboard stats populate |
| 4 | Admin Panel | **Fee Structure** → add a head (`POST /api/fees/structure`) | `feestructures` row | Admin Panel Fee Collection dropdown lists it |
| 5 | Admin Panel | **Monthly Challans** → generate bulk (`POST /api/fees/challans/generate-bulk`) | `feechallans` rows, one per student | Parent portal **Fee Status → Monthly Fee Challans** tab lists them and the 3-part PDF downloads (`GET /api/fees/challans/:id/pdf`) |
| 6 | Admin Panel | **Fee Collection** → record payment (`POST /api/fees/collection`) | `feecollections` row + receipt number | Parent portal **Payment Receipts** tab shows the receipt; **Due Reports** (`GET /api/fees/due-reports`) balance updates |
| 7 | Admin Panel | **Exams** → create exam + schedule, then **Results Overview** → `GET /api/exams/results/for-class` (add marks via `POST /api/exams/results`, correct via `PUT /api/exams/results/:id`, publish via `PUT /api/exams/:id/publish`) | `exams`, `examschedules`, `examresults` | Student portal **Exam Results** only shows results after the exam is published; **Merit List** ranks by percentage |
| 8 | Admin Panel | **Settings → Admin users** (when the card is wired) → `GET/POST/DELETE /api/settings/admins` | `users` (role admin/principal) | The new admin can log into the Admin Panel; removing them revokes access immediately |
| 9 | Admin Panel | **Settings → Academic year** → `PUT /api/settings/academic-years/:id/set-current` | exactly one year `current: true` | All year-scoped reports follow the new current year |

### 3.3 Handshake contract (data shapes)

Every endpoint returns the envelope:

```json
{ "success": true, "data": ..., "message": "..." }
```

Frontend service files unwrap `response.data` via the axios interceptor, so a
page does `res.data` → your array/object. Key shapes:

- `GET /exams/results/for-class` → `data` = array of
  `{ _id, examId:{title}, studentId:{name,grNumber}, classId:{name,grade,section}, subject, marksObtained, maxMarks, grade }`
- `GET /exams/results/for-student/:id` → `data` = `{ results: [...], summary: { totalObtained, totalMax, percentage, subjectsCount } }`
- `GET /attendance/dashboard-stats` → `data` = `{ date, total, present, absent, late, leave, staffTotal, staffPresent, staffAbsent, staffLate, staffLeave, percentage }`
- `GET /attendance/weekly-trend?days=7` → `data` = array of `{ date, present, absent, late, leave, total }`
- `GET /attendance/class-comparison` → `data` = array of `{ classId, name, total, present, absent, late, leave, percentage }`
- `GET /attendance/status-breakdown` → `data` = `{ total, present, absent, late, leave, students:{...}, staff:{...} }`
- `GET /attendance/recent-activity` → `data` = array of `{ id, name, grNumber, role, status, date, checkInTime, source }`
- `GET /settings/admins` → `data` = array of `{ id, name, email, role, addedAt }`
- `GET /settings/academic-years` → `data` = array of `{ id, name, startDate, endDate, current }` (auto-seeds a default year on first call)
- `PUT /content/:id/approval` body → `{ approval: "pending" | "approved" | "rejected" }`

---

## 4. Curl smoke tests (quick sanity, no UI needed)

```bash
# 1) Login (admin) and capture the token
TOKEN=$(curl -s http://localhost:5000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"123"}' | jq -r '.data.accessToken')

# 2) Attendance dashboard stats (admin panel cards)
curl -s http://localhost:5000/api/attendance/dashboard-stats \
  -H "Authorization: Bearer $TOKEN" | jq '.data'

# 3) Exam results overview (admin panel Results page)
curl -s "http://localhost:5000/api/exams/results/for-class" \
  -H "Authorization: Bearer $TOKEN" | jq '.data'

# 4) Publish an exam
curl -s -X PUT http://localhost:5000/api/exams/<EXAM_ID>/publish \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"published":true}' | jq '.data.published'

# 5) Settings — admin users + academic years
curl -s http://localhost:5000/api/settings/admins -H "Authorization: Bearer $TOKEN" | jq '.data'
curl -s http://localhost:5000/api/settings/academic-years -H "Authorization: Bearer $TOKEN" | jq '.data'

# 6) Content approval (teacher upload → admin approves)
curl -s -X PUT http://localhost:5000/api/content/<CONTENT_ID>/approval \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"approval":"approved"}' | jq '.data.approval'
```

---

## 5. What to check when something still 404s

1. Open DevTools → Network and look at the failing request path.
2. Compare it with `backend/src/routes/*.routes.js` and the mount in
   `backend/src/routes/index.js` (prefix `/api` + router path).
3. Confirm the controller function is exported (a missing export throws at
   require time and kills the server — check `node --check` + server logs).
4. Role gate: the failing caller's role must be in the route's `allowRoles(...)`.
5. Tenant scope: a principal/teacher is scoped to their campus, an admin to
   their school, a superadmin to `X-Tenant-School-Id`. If a record was created
   under a different school/campus, the scoped query won't see it.

---

## 6. Files touched in this pass

**Backend**
- `src/controllers/attendance.controller.js` — +6 endpoints
- `src/routes/attendance.routes.js` — +6 routes
- `src/controllers/exam.controller.js` — +4 endpoints (`setPublished`, `getResultsForClass`, `getResultForStudent`, `updateResult`)
- `src/routes/exam.routes.js` — +4 routes
- `src/models/Exam.js` — `published` field
- `src/controllers/content.controller.js` — +2 endpoints (`updateContent`, `setContentApproval`)
- `src/routes/content.routes.js` — +2 routes
- `src/models/Content.js` — `approval` field
- `src/controllers/settings.controller.js` — +7 endpoints (profile, admins, academic years)
- `src/routes/settings.routes.js` — +7 routes

**Frontend**
- `superadmin/src/services/feeApi.js` — rewritten to the new fee contract
- `adminpanel/src/services/staffApi.js`, `superadmin/src/services/staffApi.js` — leave-status URL fix
- `adminpanel/src/services/settingsApi.js`, `superadmin/src/services/settingsApi.js` — `getSettings`/`updateSettings` added
