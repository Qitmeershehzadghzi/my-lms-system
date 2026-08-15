# School Management SaaS — Backend Plan & Spec (v4)

> **Ye document kisi bhi backend agent ko de do — isi hisaab se kaam hoga.**
> Har section me status hai: ✅ **DONE** (implemented + smoke-test verified)
> ya 📋 **ROADMAP** (abhi nahi bana, agla kaam yehi hai).

---

## 1. Plan — one-paragraph summary

Multi-tenant SaaS: **100+ schools**, har school ke **1 ya 10+ campuses**.
Roles:

| Role | Kaun hai | Kya kar sakta hai |
|---|---|---|
| **Super Admin** | Platform owner (aap) | Sab schools ka data, admins approve/reject |
| **Admin** | Har school ka owner (self-register) | School + campuses + principals banata hai |
| **Principal** | Har campus ka 1 principal | Apne campus ke students/teachers banata hai |
| **Student** | Class me padhta hai | Apna GR, QR card, attendance, results |
| **Teacher** | Campus ka staff | Classes, attendance, marks |
| **Parent** | Bachchon ke walidain | Apne child/children ki progress |

**Key rules (✅ implemented):**
1. **Admin** normal website ki tarah register karta hai (name/email/password)
   → **OTP** email se verify → **Super Admin approve** kare ya na kare.
   Approve hone se pehle admin ko **sirf "Approval Pending" screen** dikhti hai
   (login to ho jata hai, baaki saari APIs 403 deti hain).
2. **GR number** = `SchoolCode + CampusNo + Sequence`. Examples:
   - AK Academy (code `AK`), campus 1, 1st user → **`AK101`**
   - AK Academy, campus 5, 1st user → **`AK501`**
   - AK Academy, campus 4, 100th user → **`AK4100`**
   - The Educator (code `TE`), campus 1, 1st user → **`TE101`**
3. **School code** 2 letters — **AI** banata hai school name se (`AK Academy` → `AK`).
4. Admin/Principal ke banaye har user ka **default password `123`**
   (`DEFAULT_USER_PASSWORD` se configurable). Principal/Admin user ko batata hai.
5. Har user ko **ID card** (JSON + PDF + **QR code**) milta hai; QR scan se
   attendance hoti hai.
6. Har naya user banne par **GR +1** hota hai (atomic counter — kabhi reuse nahi).
7. Super Admin ki email/password **backend .env** me (`SUPERADMIN_EMAIL`,
   `SUPERADMIN_PASSWORD`); `npm run seed` se account banta hai.

---

## 2. Roles & Hierarchy (✅)

```
Super Admin  (platform owner — .env se login)
   │
   ├── Admin (1 per school — self-register + OTP + approval)
   │      │
   │      ├── Campus 1 ── Principal 1 ── Teachers, Students, Parents
   │      ├── Campus 2 ── Principal 2 ── Teachers, Students, Parents
   │      └── ... (campus 10 tak)
   │
   └── (SuperAdmin direct onboarding: /auth/register-school)
```

- **1 school = 1 admin**; admin **sare campuses** dekhta hai.
- **1 campus = 1 principal** (dusra banane par error — enforced).
- **Principal sirf apne campus** ka data (isolation — enforced in middleware + queries).
- **Student/Teacher** apne **GR number** se login karte hain.
- **Parent** apne `childrenIds` se linked children ka data hi dekh sakta hai.
- School ke 1 hi campus ho to bhi same flow: school → auto "Main Campus" → principal.

Role hierarchy (RBAC — `RoleMaster` model + `role.middleware.js`):
`superadmin ⊃ admin ⊃ principal ⊃ teacher`. Principal ko teacher ke permissions
bhi milte hain, etc.

---

## 3. GR Number Logic (✅ — MOST IMPORTANT)

### Formula
```
GR = <SchoolCode><CampusNo><Sequence>
SchoolCode = 2 letters (AI), e.g. "AK", "TE"
CampusNo   = campus number (1..N), auto-assigned per school
Sequence   = per-(school,campus) counter, 1 se start, minimum 2 digits: 01, 09, 10, 100
```

### Examples
| School | Code | Campus | Sequence | GR |
|---|---|---|---|---|
| AK Academy | AK | 1 | 1 | **AK101** |
| AK Academy | AK | 5 | 1 | **AK501** |
| AK Academy | AK | 4 | 100 | **AK4100** |
| The Educator | TE | 1 | 1 | **TE101** |

### Implementation (done)
- **`GRCounter`** model `{ schoolId, campusId, sequence }` — atomic
  `findOneAndUpdate({ $inc: 1 }, { upsert })`. Do concurrent requests kabhi
  same number nahi le sakte.
- Sequence **kabhi reset/reuse nahi** (soft-deleted user ka number wapas nahi).
- `String(seq).padStart(2,"0")` → `01`..`100`.
- Compact format theoretically ambiguous (campus 4/seq 101 vs campus 41/seq 1
  dono `AK4101`) — unique-index collision check + counter advance handles it.
- Login **GR number se exact string match** (`grNumber` field, uppercase).
- Legacy migration helper: `AK-01-0001` → `AK101` (see `scripts/migrate-gr-numbers.js`).

---

## 4. School Code — AI 2-letter (✅)

- Admin school name dalta hai → backend **AI** se 2-letter code mangta hai
  (prompt: *"Reply with ONLY 2 uppercase letters"*, temperature 0).
- **Fallback** (koi AI key nahi): pehle 2 words ke pehle letters
  (`The Educator` → `TE`); single word → pehle 2 letters.
- **Uniqueness:** pehla school code plain (`AK`), collision par suffix (`AK1`, `AK2`…)
  — `SchoolCodeCounter` atomic.
- Live preview: `GET /api/schools/suggest-code?name=AK%20Academy` → `{ code: "AK" }`.
- Config: `AI_API_KEY`, `AI_BASE_URL` (OpenAI-compatible), `AI_MODEL`.
  Koi bhi provider chalega: OpenAI / Groq / DeepSeek.

---

## 5. Authentication & Approval Flow (✅)

### 5.1 Admin self-registration (public)
```
POST /api/auth/register  { name, email, password }
  → role="admin", approvalStatus="pending", emailVerified=false
  → 6-digit OTP (bcrypt-hashed, 10 min TTL, 5 attempts) → nodemailer se bheja
  → response me devOtp (sirf non-production me)

POST /api/auth/verify-otp  { email, otp }   → emailVerified=true
POST /api/auth/resend-otp  { email }        → naya OTP
POST /api/auth/login       { identifier, password, role }
  → approved: normal login
  → pending + verified: login ho jata hai, response me pending:true
    → frontend "Approval Pending" screen
    → baaki SAARI APIs 403 (requireActiveAccess gate)
  → rejected: login impossible (403)
```

### 5.2 Super Admin approval
```
GET  /api/admin/pending-approvals   → pending admins
POST /api/admin/approve { userId }  → approved + notification email
POST /api/admin/reject  { userId }  → rejected + notification email
```
SuperAdmin sab schools ka data dashboard me dekhta hai.

### 5.3 Login (single endpoint, all roles)
```
POST /api/auth/login  { identifier: email OR GR number, password, role }
```
- Access + refresh token (refresh **rotating + revocable**, DB-backed).
- Pending admins sirf auth routes use kar sakte hain.
- `mustChangePassword` gate: jab force-change on ho to sirf change-password
  route khulta hai.

### 5.4 Password recovery (✅)
```
POST /api/auth/forgot-password { email }      → reset OTP email (generic response)
POST /api/auth/reset-password  { email, otp, newPassword }  → OTP single-use
POST /api/auth/change-password { currentPassword, newPassword }
```

---

## 6. Creation Flows (✅)

### 6.1 School creation (TWO paths — v4)

**Path A — Admin (needs SuperAdmin approval):**
```
POST /api/school-requests  { schoolName, city, address, contactEmail, contactPhone, tagline }
→ SchoolRequest { status: "pending" } (admin ke paas sirf 1 pending request ho sakti hai)

GET /api/school-requests/mine            → admin apna request status dekhta hai
GET /api/school-requests?status=pending  → superadmin pending list
POST /api/school-requests/:id/approve    → SUPERADMIN approve:
     → School create (AI code) + first campus ("Main Campus", campusNo=1)
     → admin ko schoolId/campusId assign
     → admin ko email: "sign in again to continue" (fresh tokens ke liye re-login)
POST /api/school-requests/:id/reject  { reason? } → status rejected + email
```
`POST /api/schools` ab **SIRF superadmin** create kar sakta hai (direct, approved).

**Path B — SuperAdmin direct (no approval needed):**
`POST /api/schools` ya `POST /api/auth/register-school` (school + campus +
approved admin + tokens, ek hi request me).

### 6.2 Admin creates Campus
```
POST /api/schools/:schoolId/campuses  { name, location }
→ campusNo auto = next (1, 2, 3…)
```

### 6.3 Admin creates Principal
```
POST /api/schools/:schoolId/principals  { name, email, campusId, ... }
→ campus me already principal → ERROR (1 campus = 1 principal)
→ GR number (e.g. AK101), QR code, ID-card data
→ password = "123" (default) → notification email me GR + password
→ Principal apne GR se login karta hai
→ Dashboard/me me "Principal of Campus <N>" (campus.campusNo)
```

### 6.4 Principal creates Students / Teachers
```
POST /api/campuses/:campusId/students  { name, email, classId?, guardian?, parentEmail?, parentPhone? }
POST /api/campuses/:campusId/teachers  { name, email, subject?, classIds?, ... }
→ GR auto +1, QR + ID-card data
→ password = "123"
→ parentEmail/parentPhone diya to parent account auto-create ya link
```
Admin bhi inhi endpoints ko use kar sakta hai (campusId body me de kar).

### 6.5 Parent
- 1 ya zyada children (`childrenIds`); sirf apne children ka data.
- Student delete hone par childrenIds se auto-unlink.
- Password "123" default.

### 6.6 School without extra campuses
Same flow — school → auto campus 1 → principal → students/teachers.

---

## 7. ID Card, QR Code & PDF (✅)

### JSON
```
GET /api/idcard                       → apna card
GET /api/students/:id/id-card, /teachers/:id/id-card,
    /principals/:id/id-card, /parents/:id/id-card → role-based
```
Card: `{ cardId, grNumber, name, role, photoUrl, qrCode, school, campus, issuedAt, valid }`

### QR
- Har user ko **unique random string** (`qrCode`) — QR me personal data plain nahi.
- QR frontend par render hota hai (string se). PDF ke andar bhi image hoti hai.
- **Public gate lookup (attendance base):**
  `GET /api/public/qr/:code` (no auth, rate-limited) → `{ id, name, role, grNumber, isValid, school, campus }`

### PDF (✅)
```
GET /api/idcards/:userId/pdf                → PDF download (pdfkit, CR80 85.6×54mm)
GET /api/idcards/:userId/pdf?upload=true    → Cloudinary upload → { pdfUrl } (JSON)
```
- PDF me: school name + code, initials/photo, name, role, GR, campus, QR image.
- QR image `qrcode` package se; PDF buffer Cloudinary folder `id-cards/`.

### Cloudinary (✅)
```
POST /api/upload  (multipart, field "file") → { url, publicId }
```
- Photos, logos. Config: `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET`.
- Configured nahi to upload 503 (clear message) — PDF download bina Cloudinary ke chalta hai.

---

## 8. Emails — nodemailer (✅)

Har email real SMTP se jata hai (`email.service.js` + `notification.service.js`):

| Function | Kab |
|---|---|
| `sendOTP` | admin register / verify |
| `sendPasswordReset` | forgot-password |
| `sendWelcomeEmail` | superadmin direct onboarding |
| `sendNotification` | account created / GR / temp password / approve / reject / reset |

> SMTP configured nahi (dev) → console par log + `devOtp` response me. Flow kabhi crash nahi hota.
> Config: `SMTP_HOST/PORT/SECURE/USER/PASS/EMAIL_FROM` (Gmail app password OK).
> Setup steps: `backend/README.md` section 3.

---

## 9. Default Password Policy (✅)

| Account | Password |
|---|---|
| Super Admin | `.env` `SUPERADMIN_PASSWORD` |
| Admin (self-register) | khud choose (min 8 chars, Joi) |
| Principal/Teacher/Student/Parent | **`123`** (`DEFAULT_USER_PASSWORD`) |
| Admin-initiated reset | secure random temp (`generateTemporaryPassword`) + force change |

---

## 10. Environment Variables (complete list)

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://localhost:27017/school_management
JWT_SECRET=change_me
JWT_EXPIRES_IN=1d
JWT_REFRESH_SECRET=change_me
JWT_REFRESH_EXPIRES_IN=7d
CORS_ORIGINS=*
SUPERADMIN_EMAIL=superadmin@school.edu
SUPERADMIN_PASSWORD=SuperAdmin@123
SUPERADMIN_NAME=Platform Super Admin
# Email (nodemailer SMTP)
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
EMAIL_FROM="School Management <no-reply@school.local>"
# Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_UPLOAD_ENABLED=true
# AI school-code (OpenAI-compatible)
AI_API_KEY=
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
# Default credentials
DEFAULT_USER_PASSWORD=123
FORCE_PASSWORD_CHANGE_ON_CREATE=false
```

---

## 11. API Map (status)

| Method | Path | Access | Status |
|---|---|---|---|
| GET | /health | public | ✅ |
| POST | /api/auth/register | public | ✅ |
| POST | /api/auth/verify-otp | public | ✅ |
| POST | /api/auth/resend-otp | public | ✅ |
| POST | /api/auth/login | public | ✅ |
| POST | /api/auth/forgot-password | public | ✅ |
| POST | /api/auth/reset-password | public | ✅ |
| POST | /api/auth/refresh, /logout | public (refresh token) | ✅ |
| POST | /api/auth/change-password | auth | ✅ |
| GET | /api/auth/me, PUT /update-profile | auth | ✅ |
| POST | /api/auth/register-school | superadmin | ✅ |
| GET | /api/public/qr/:code | public | ✅ |
| GET | /api/admin/pending-approvals, /admins | superadmin | ✅ |
| POST | /api/admin/approve, /reject | superadmin | ✅ |
| POST | /api/schools | superadmin (admin = request flow) | ✅ |
| GET | /api/schools, /:id, PUT /:id | admin/superadmin | ✅ |
| POST | /api/school-requests | admin | ✅ |
| GET | /api/school-requests/mine | admin | ✅ |
| GET | /api/school-requests?status= | superadmin | ✅ |
| POST | /api/school-requests/:id/approve, /:id/reject | superadmin | ✅ |
| GET | /api/schools/suggest-code?name= | admin/superadmin | ✅ |
| POST | /api/schools/:id/campuses | admin/superadmin | ✅ |
| GET/PUT | /api/schools/:id/campuses(/:campusId) | admin/superadmin | ✅ |
| POST | /api/schools/:id/principals | admin/superadmin | ✅ |
| CRUD | /api/principals (+ status, reset-password, id-card) | admin/superadmin | ✅ |
| POST | /api/campuses/:id/students, /teachers | admin/principal/superadmin | ✅ |
| CRUD | /api/students (+ reset-password, id-card, parents link) | role-based | ✅ |
| CRUD | /api/teachers (+ status, reset-password, id-card) | role-based | ✅ |
| CRUD | /api/parents (+ children, reset-password, id-card) | role-based | ✅ |
| GET | /api/idcard(/:userId) , /:userId/pdf[?upload=true] | role-based | ✅ |
| POST | /api/upload | auth | ✅ |
| GET | /api/dashboard | all roles | ✅ |
| GET | /api/weak-topics/mine | student | ✅ |
| GET | /api/weak-topics/child/:studentId | parent | ✅ |
| GET | /api/weak-topics/student/:studentId | teacher/principal/admin/superadmin | ✅ |
| POST | /api/weak-topics/student/:studentId/generate | teacher/principal/admin/superadmin | ✅ |
| GET | /api/weak-topics/class/:classId | teacher/principal/admin/superadmin | ✅ |

---

## 12. ✅ DONE vs 📋 ROADMAP

**✅ DONE (smoke-test verified, 67 checks):**
- Roles + RBAC hierarchy + tenant/campus isolation
- Admin self-register → OTP (nodemailer) → approval flow
- School-creation request flow (admin requests → superadmin approves → school auto-created)
- API client built on axios (frontend + admin panel) with token-refresh interceptor
- GR number atomic generation + AI school code
- School → Campus → Principal → Student/Teacher/Parent creation, all with ID card + QR
- ID card JSON + PDF (pdfkit) + Cloudinary upload
- QR public gate lookup (attendance ke liye ready base)
- JWT access + rotating refresh, logout, forgot/reset password
- Emails (OTP/welcome/notification) real SMTP
- Role-aware dashboard, rate limiting, soft delete, validation (Joi)
- Seed script + end-to-end smoke test
- **AI Weak-Topic Report** — ExamResults se per-subject % + class average;
  AI (OpenAI-compatible, `AI_API_KEY`) se English + simple Urdu summary aur
  revision tips (AI na ho to deterministic fallback). Parent ko email (abhi)
  + WhatsApp (jab `WHATSAPP_PHONE_ID`/`WHATSAPP_TOKEN` set ho) se notify,
  `notifiedVia` audit trail ke saath. Teachers ke liye class-level weakness
  overview. (Model: `WeakTopicReport`; services: `weakTopic.service.js` +
  `whatsapp.service.js`; frontend: student/parent/teacher "Weak-Topic
  Report" pages)

**📋 ROADMAP — abhi nahi bana (frontend me pages hain, backend `NOT_AVAILABLE` marker deta hai):**
- **Attendance** — QR scan se mark attendance + reports (base ready: `/api/public/qr/:code`)
- **Classes** — `Class` collection + class CRUD (student/teacher `classId`/`classIds` fields ready)
- **Exams / Results / Merit list**
- **Fees / Fee structure / Due reports**
- **Notices**
- **Timetable / Exam schedule**
- **Homework / Lesson plans**
- **Staff leave / Staff attendance**
- **Messages (parent ↔ teacher)**
- **Content (uploads for classes)**

> In modules ka API pattern already set hai: `GET /api/<module>` role-aware +
> tenant-scoped, `success(res, data, message)` response shape, `ApiError` for
> errors. Naye module banate waqt `dashboard.controller.js` ke `NOT_AVAILABLE`
> markers bhi replace karne hain.

---

## 13. Validation & Running

```bash
cd backend
npm run dev     # server port 5000
npm run seed    # RoleMaster + SuperAdmin
npm run smoke   # 67 end-to-end checks
```

Setup guide (email/cloudinary/AI keys): **`backend/README.md`**
