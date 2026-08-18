# Commercial Upgrade API — Pakistan School ERP 2026

Documentation for the modules added on top of the existing ERP:

1. Digital Clearance & Certificates
2. Session-End Bulk Promotion
3. Fee Concession Engine
4. 1BILL / 1LINK Automated Fee Payments
5. Biometric Attendance (ZKTeco/eSSL ADMS push)
6. Unified Audit & Permissions
7. Reporting Integration

All authenticated endpoints follow the existing envelope:
`{ success: true, data, message }` and are **tenant-scoped** (school via JWT,
campus for principals/teachers; superadmin via `X-Tenant-School-Id`).

---

## 1. Certificates

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/certificates/clearance/:studentId` | admin/principal/superadmin + `certificates.clearance` | Clearance check (0 fee due + 0 unreturned books) |
| POST | `/api/certificates/issue` | admin/principal/superadmin + `certificates.issue` | Issue SLC / Character Certificate |
| GET | `/api/certificates` | admin/principal/superadmin | List certificates (`?studentId=&certificateType=`) |
| GET | `/api/certificates/:id/pdf` | owner roles | Generated PDF with QR + security hash |
| GET | `/api/certificates/verify/:hash` | **public** | Verify genuineness by hash |

### POST `/api/certificates/issue`
```json
{
  "studentId": "…",
  "certificateType": "leaving",        // "leaving" | "character"
  "leavingDate": "2026-06-30",
  "reasonForLeaving": "Family relocation to Lahore",
  "conduct": "Good",
  "forceIssue": false                   // bypass clearance (audit-logged)
}
```
Clearance failure → `409` with the outstanding fee/books details.

Public verification returns only display-safe data (student name, GR,
class, school, dates, certificate number) — **never internal MongoDB IDs**.

---

## 2. Session-End Bulk Promotion

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/academics/promote-bulk` | admin/principal/superadmin + `academics.promote` | Promote/repeat a batch of students |
| GET | `/api/academics/promotions` | admin/principal/superadmin | Promotion history (`?academicYear=&classId=`) |

### POST `/api/academics/promote-bulk`
```json
{
  "sourceClassId": "…",
  "sourceSection": "A",
  "destinationClassId": "…",           // promoted: new class
  "destinationSection": "B",           // OR a section in the same grade
  "academicYear": "2026-2027",
  "studentIds": ["…", "…"],
  "promotionType": "promoted"          // "promoted" | "repeater"
}
```
Response (HTTP `200`, or `207` when some failed):
```json
{
  "total": 20, "promoted": 18, "repeaters": 1, "failed": 1,
  "results": [{ "studentId": "…", "name": "Ali", "status": "promoted", "reason": "" }]
}
```
Safety: MongoDB transaction when supported (replica set), unique
`(schoolId, academicYear, studentId)` PromotionLog index blocks duplicates,
historical results/attendance are never mutated.

---

## 3. Fee Concession Engine

Concessions live on **FeeStructure.discountRules** (configured per school, not
hard-coded) and per-student assignments on the User.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| PUT | `/api/fees/structure/:id` | admin/principal/superadmin | Set `discountRules` on a structure |
| POST | `/api/fees/concessions/assign` | admin/principal/superadmin + `fees.manage_concessions` | Assign a scholarship to a student |
| GET | `/api/fees/concessions/student/:studentId` | staff + owner | List a student's concessions |

Rule shape (in `discountRules`):
```json
{
  "code": "SIBLING_2", "label": "Second Child Discount",
  "discountType": "percentage", "value": 20,
  "priority": 0, "appliesTo": "siblings",
  "startDate": null, "endDate": null, "isActive": true
}
```
Convention: `SIBLING_2` → 2nd child, `SIBLING_3` → 3rd+ child,
`appliesTo: "staffChildren"`, `"all"`. Per-student scholarships always win
over family rules. The generated 3-part challan shows original fee, discount,
reason, and the net payable; the ledger records the concession separately
(`FeeChallan.concession`, `FeeCollection.concession`).

---

## 4. 1BILL / 1LINK Automated Payments

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/webhooks/1bill/payment-update` | **HMAC signature** | Payment reconciliation webhook |

Every generated challan now carries a deterministic **`consumerNumber`**
(13-digit biller format). The webhook:

1. Verifies `X-1Bill-Signature` = `base64(hmac-sha256(ONEBILL_SECRET_KEY, rawBody))`.
2. Finds the challan by `consumerNumber`.
3. Verifies the amount matches `payableWithinDueDate`.
4. Atomically marks it `paid` (concurrent/duplicate webhooks are no-ops via
   `status ≠ paid` + `payment.idempotencyKey` filters).
5. Creates the `FeeCollection` ledger row with provider transaction reference.
6. Dispatches a WhatsApp confirmation to the parent (existing service).

Payload (normalized; unknown provider fields are allowed):
```json
{
  "consumerNumber": "0001000000101",
  "amount": 12000,
  "transactionRef": "TXN-2026-000123",
  "paymentMode": "IBFT",
  "responseCode": "00",
  "paymentDate": "2026-08-10T09:30:00Z"
}
```
Idempotency: re-sending the same `transactionRef` returns `200 { duplicate: true }`
without side effects. Provider specifics (headers, field names, HMAC scheme)
are isolated in `backend/src/services/payment.service.js` — swap providers
there without touching business logic.

---

## 5. Biometric Attendance (ADMS / ZKTeco / eSSL)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/biometric/adms/push` | **device token** (or `BIOMETRIC_DEV_MODE`) | Punch data from devices |
| GET | `/api/biometric/devices` | staff + `biometric.manage` | List devices |
| POST | `/api/biometric/devices` | staff + `biometric.manage` | Register a device |
| PUT | `/api/biometric/devices/:id` | staff + `biometric.manage` | Update a device |
| DELETE | `/api/biometric/devices/:id` | staff + `biometric.manage` | Remove a device |
| POST | `/api/biometric/process-absences` | staff + `attendance.manage` | Mark no-punch students absent + WhatsApp alert |

Device registration body: `{ deviceId, name, ipAddress, port, location, protocol, authToken, campusId }`.
Push body (single or batch):
```json
{ "deviceId": "ZK-01", "punches": [ { "biometricId": "104", "timestamp": "2026-08-17T08:05:00Z", "status": "present" } ] }
```
Matching: `biometricId` or GR number, **within the device's own school only**.
Duplicate punches per student/day are dropped (unique index). Attendance
records store `source: "biometric"`, `deviceId`, and the punch `biometricId`.

---

## 6. Audit & Permissions

- **Permissions** are enforced via `requirePermission(...)` on sensitive
  routes: `certificates.view`, `certificates.issue`, `certificates.clearance`,
  `academics.promote`, `fees.manage_concessions`, `fees.view_payments`,
  `payments.manage`, `biometric.manage`, `attendance.manage`.
- **Audit logs** are written by `services/audit.service.js` for every
  sensitive operation (certificate issuance, promotions, concession changes,
  challan generation, webhook reconciliation, device management, absence
  passes). Each entry stores user, tenant, action, affected record, timestamp,
  IP/user-agent, and before/after values (secrets stripped).

---

## 7. Reporting

`GET /api/finance/overview` now additionally returns:

| Key | Meaning |
|---|---|
| `concessions.totalDiscounts` | Total concessions granted on challans |
| `automatedPayments.onlinePaymentCount/Amount` | Paid via 1BILL/1LINK |
| `automatedPayments.failedPaymentCount` | Webhook attempts that never reconciled |
| `academics.promoted/repeaters` | Session-end promotion counts |
| `certificates.issued` | Certificates issued |
| `attendance.biometric/manual/totalToday` | Attendance source split today |

The admin panel **Financial Reports** page renders these as a
"Commercial & Operations" card row.

---

## Environment variables (Module 10)

| Variable | Purpose | Default |
|---|---|---|
| `PUBLIC_APP_URL` | Base URL embedded in certificate QR codes | `http://localhost:5173` |
| `CERTIFICATE_HASH_SECRET` | Mixed into certificate hashes | dev default |
| `ONEBILL_ENABLED` | Enable 1BILL webhook flow | false |
| `ONEBILL_MERCHANT_ID` | Provider merchant ID | "" |
| `ONEBILL_SECRET_KEY` | Webhook HMAC secret | "" |
| `ONEBILL_BILLER_CODE` | Consumer-number biller prefix (align with provider spec) | `0001` |
| `ONEBILL_DEV_MODE` | Accept unsigned webhooks (**dev only**) | false |
| `BIOMETRIC_DEV_MODE` | Accept device pushes without registration (**dev only**) | false |
| `BIOMETRIC_SCHOOL_START_TIME` | Cut-off time for absence passes | `08:00` |

---

## Rate limiting

- `/api/webhooks` → 60 req / 15 min (replay containment)
- `/api/biometric/adms/push` → 600 req / 15 min (busy campuses)
- Existing auth/public limits unchanged.
