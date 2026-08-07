# School Management SaaS — Backend

Multi-tenant school management backend (Express + MongoDB + Mongoose).

Roles: **Super Admin → Admin → Principal → Teacher / Student / Parent**, with
School → Campus hierarchy and automatic **GR-number** generation.

> 🔊 **Urdu me quick summary:** Backend **mukammal hai aur smoke test 67/67 pass
> karta hai**. Sirf aapko apni keys `.env` me dalni hain (email, cloudinary, AI) —
> wo keys ye README batata hai. Flow samajhne ke liye `docs/BACKEND_PLAN.md` padho.

---

## 1. Requirements

| Cheez | Version |
|---|---|
| Node.js | 18+ (24 tested) |
| MongoDB | 4.4+ locally running on `mongodb://localhost:27017` |

Check:
```bash
node --version
# MongoDB chal raha ho — bas localhost:27017 par chalna chahiye
```

---

## 2. Setup (5 minute)

```bash
cd backend
npm install          # dependencies install (already done in this repo)
cp .env.example .env # agar .env nahi hai (ye repo me .env already hai)
npm run seed         # RoleMaster + SuperAdmin bana deta hai (env se)
npm run dev          # server start (port 5000)
```

- Server start hote hi: `http://localhost:5000/health` → `{ success: true }`
- SuperAdmin login: `SUPERADMIN_EMAIL` / `SUPERADMIN_PASSWORD` (.env me).

---

## 3. Email (nodemailer SMTP) — OTP ke liye zaroori

Admin registration aur forgot-password me **OTP email** bhejna hota hai.
Ye abhi `.env` me khali hai, is liye development me OTP **console par print**
hota hai aur `devOtp` API response me milta hai (test karne ke liye kaafi hai).

**Real emails ke liye (Gmail):**

1. Gmail me jao → **Google Account → Security**
2. **2-Step Verification** ON karo
3. **App passwords** → select app = *Mail* → naya password banao
   (16 characters ka milta hai — wo `SMTP_PASS` hai, aapka Gmail password nahi)
4. `.env` me bharo:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=you@gmail.com
   SMTP_PASS=abcd efgh ijkl mnop      # app password (spaces ke saath bhi chalta hai)
   EMAIL_FROM="School Management <you@gmail.com>"
   ```
5. Server restart karo. Ab OTP, welcome aur notification emails real jaate hain.

> Kisi aur provider (Zoho, Outlook, SMTP2GO…) se bhi chalega — bas host/port
> wahi daalo. Email bhejne me fail hone par API **crash nahi hota**, sirf log
> hota hai (`sent:false`) — dev me `devOtp` phir bhi response me milta hai.

---

## 4. Cloudinary — ID card PDF + photos + logos

ID card ki **PDF Cloudinary par upload** hoti hai (`?upload=true`) aur student/
teacher photos, school logos bhi. Bina keys ke: PDF download (stream) chalta hai,
lekin upload 503 deta hai.

**Setup:**

1. https://cloudinary.com → free account banao
2. Dashboard → **API Keys** section → teeno values milti hain:
   ```env
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=123456789012345
   CLOUDINARY_API_SECRET=abcdefghijklmnopqrstuvwxyz
   CLOUDINARY_UPLOAD_ENABLED=true
   ```
3. Server restart. Ab:
   - `GET /api/idcards/:userId/pdf?upload=true` → PDF Cloudinary par jati hai → `{ pdfUrl }`
   - `POST /api/upload` (multipart `file`) → photos/logos Cloudinary par

---

## 5. AI — 2-letter school code

School name se 2-letter code AI banata hai: **"AK Academy" → AK**, **"The Educator" → TE**.
Bina key ke **fallback** chalta hai (pehle 2 words ke pehle letters: `The Educator` → `TE`).

Koi bhi **OpenAI-compatible** API key chalegi (OpenAI, Groq, DeepSeek, …):
```env
AI_API_KEY=sk-...
AI_BASE_URL=https://api.openai.com/v1     # ya https://api.groq.com/openai/v1
AI_MODEL=gpt-4o-mini
```

Try karo: `GET /api/schools/suggest-code?name=AK%20Academy` (login ke baad).

---

## 6. Default passwords

| Account | Password |
|---|---|
| Super Admin | `.env` → `SUPERADMIN_PASSWORD` |
| Admin (self-register) | khud choose karta hai |
| Principal/Teacher/Student/Parent (created by admin/principal) | **`123`** (default) — `DEFAULT_USER_PASSWORD` se change ho sakta hai |

`FORCE_PASSWORD_CHANGE_ON_CREATE=false` hai, is liye naye users ko password
change karna **zaroori nahi** — wo "123" se hi login karte hain.

---

## 7. Seed + Smoke test

```bash
npm run seed      # RoleMaster (6 roles) + SuperAdmin — safe to re-run
npm run smoke     # poori flow ki test: 67 checks (MongoDB + empty DB chahiye)
```

Smoke test kya check karta hai: admin register → OTP → pending → superadmin
approve → school → campus → principal (GR) → students (GR+1) → parent →
teacher → role guards → campus isolation → ID cards → dashboard → reset
password → refresh rotation → logout → forgot/reset password → soft delete.

---

## 8. Scripts

| Command | Kya karta hai |
|---|---|
| `npm run dev` | nodemon se server (port 5000) |
| `npm start` | production start |
| `npm run seed` | RoleMaster + SuperAdmin seed |
| `npm run smoke` | end-to-end smoke test |

---

## 9. Structure

```
backend/
├── server.js              # entry point
├── src/
│   ├── app.js             # express app (helmet, cors, rate-limit, routes)
│   ├── config/env.js      # saare env vars (safe defaults)
│   ├── models/            # User, School, Campus, GRCounter, SchoolCodeCounter, RoleMaster, RefreshToken
│   ├── controllers/       # auth, school, admin, principal, student, teacher, parent, idCard, dashboard, upload, public
│   ├── services/          # auth, user (GR logic), email (nodemailer), notification, pdf, qr, cloudinary, ai
│   ├── middlewares/       # protect (JWT), active-access, tenant scope, role RBAC, error handlers
│   ├── routes/            # /api/* route groups
│   ├── validators/        # Joi schemas
│   └── utils/
└── scripts/               # seedSuperAdmin.js, smoke-test.js
```

Poori spec aur API map: **`docs/BACKEND_PLAN.md`** (backend agent ko deni hai — wahi source of truth hai).
