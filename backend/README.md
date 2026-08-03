# School Management System — Backend API

Express + MongoDB backend built to match the exact mock API contracts used by
your `frontend/` (Student/Teacher/Parent) and `admin-panel/` (Super Admin/Admin/
Principal) apps — based on the Antigravity audit report of both projects.

## Setup

```bash
npm install
cp .env.example .env
# fill in MONGO_URI, JWT secrets, Cloudinary keys
npm run dev
```

Server runs on `http://localhost:5000`. Health check: `GET /health`.

In your `frontend/.env` and `admin-panel/.env`, set:
```
VITE_API_BASE_URL=http://localhost:5000/api
```

## Key contract decisions (read this before extending)

Your two frontends were built with slightly different mock data shapes. This
backend resolves every mismatch found in the audit so BOTH apps work against
the same database without needing frontend code changes:

1. **Roles** — DB stores canonical lowercase-no-space roles: `superadmin`,
   `admin`, `principal`, `teacher`, `student`, `parent`, `staff`.
   `utils/roleMap.js` converts `"Super Admin"` ↔ `"superadmin"` automatically
   on login/register. Login response includes both `role` (canonical) and
   `roleLabel` (Title Case, for admin-panel).

2. **Attendance** — stored as `personId` + `personType` (student/teacher/staff),
   matching admin-panel's contract. A virtual `userId` field (alias of
   `personId`) is exposed in every JSON response so the frontend's `userId`
   contract keeps working unchanged.

3. **Fees** — stored as `totalAmount`. Virtuals `amount` and `total` are both
   exposed, since frontend expects `amount` and admin-panel expects `total`.

4. **Notices** — `audience` is canonically `"school"` or `"class"`. The
   controller accepts `"all"` as input (admin-panel's term) and normalizes it
   to `"school"`.

5. **IDs** — every model uses `utils/idTransformPlugin.js` so JSON responses
   return `id` (string) instead of Mongo's `_id`, matching both mock APIs.

6. **Unified Users collection** — students, teachers, parents, staff, admins,
   principals, and superadmin are all in one `User` model with a `role` field
   — mirrors what the audit flagged needed unifying (admin-panel's `staff`
   concept, e.g. non-teaching staff, wasn't known to the frontend at all).

## Folder structure

```
src/
  config/       DB + Cloudinary
  models/       Mongoose schemas (School, User, Class, Attendance, Content,
                Exam/Result, Homework, LessonPlan, Message, Notice, Timetable,
                Fee, AcademicYear/Leave)
  controllers/  Request/response logic per resource
  routes/       Express routers (mounted under /api in routes/index.js)
  middlewares/  auth, role, validation, upload, error handling, role-presetting
  services/     QR generation, attendance rules, result/grade calculation
  utils/        apiResponse, apiError, asyncHandler, tokens, roleMap, id transform
  app.js        Express app + middleware wiring
  server.js     Entry point
```

## Multi-tenancy rule

Every query (except superadmin-only routes) MUST filter by
`schoolId: req.user.schoolId`. This is already done throughout — follow the
same pattern for anything new you add.

## First-time setup (seeding your first superadmin)

There's no public signup. Temporarily open `POST /api/auth/register` (remove
the `restrictTo` check), call it once with `role: "superadmin"`, then restore
the check. From there:
1. `POST /api/schools` (as superadmin) → create your school
2. `POST /api/auth/register` (role: `admin`) → create the school's admin
3. Log in as admin → use `POST /api/users` to add teachers/students/parents/staff,
   `POST /api/classes` for classes, etc.

## Testing checklist

- [ ] Login works with both role formats (`"student"` and `"Super Admin"`)
- [ ] Admin from School A cannot access School B's data
- [ ] Attendance scan returns `userId` field correctly aliased for frontend
- [ ] Fee record returns both `amount` and `total` fields correctly
- [ ] Notice posted with `audience: "all"` is retrievable when querying `"school"`
- [ ] Duplicate attendance scan same day returns 409, not a duplicate record
