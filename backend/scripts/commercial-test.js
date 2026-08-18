/**
 * Offline unit tests for the Commercial Upgrade modules.
 * Covers pure logic only (no database): payment-service signatures & consumer
 * numbers, Joi validation schemas, the permission matrix, and QR generation.
 *
 * Run:  node scripts/commercial-test.js
 */
const assert = require("assert");
const payment = require("../src/services/payment.service");
const { hasPermission, PERMISSIONS } = require("../src/middlewares/permission.middleware");
const v = require("../src/validators/commercial.validator");
const QRCode = require("qrcode");

let passed = 0;
const ok = (name) => {
  passed += 1;
  console.log(`  ✅ ${name}`);
};

async function testPaymentService() {
  console.log("=== Payment service (Module 4) ===");

  // Consumer number: deterministic, 13-digit biller format.
  const a = payment.generateConsumerNumber({ schoolCode: "AK", grNumber: "AK101" });
  const b = payment.generateConsumerNumber({ schoolCode: "AK", grNumber: "AK101" });
  assert.strictEqual(a, b, "consumer number must be deterministic");
  assert.match(a, /^\d{13}$/, "consumer number must be 13 numeric digits");
  assert.ok(a.startsWith("0001"), "bill code prefix present");
  ok(`consumer number ${a} — deterministic 13-digit`);

  // parsePayment normalization across provider field names.
  const parsed = payment.parsePayment({
    consumer_no: "0001000000101",
    amountPaid: 12000,
    txnRef: "TXN-1",
    channel: "IBFT",
    status: "00",
  });
  assert.strictEqual(parsed.consumerNumber, "0001000000101");
  assert.strictEqual(parsed.amount, 12000);
  assert.strictEqual(parsed.transactionRef, "TXN-1");
  assert.strictEqual(parsed.paymentMode, "IBFT");
  ok("parsePayment normalizes provider field names");

  // Signature verification.
  const secret = "test-secret";
  const crypto = require("crypto");
  const raw = JSON.stringify({ consumerNumber: "0001", amount: 100 });
  const goodSig = crypto.createHmac("sha256", secret).update(raw).digest("base64");
  assert.strictEqual(payment.verifySignature({ rawBody: raw, signature: goodSig, secret }), true, "valid signature passes");
  assert.strictEqual(payment.verifySignature({ rawBody: raw, signature: "AAAA", secret }), false, "bad signature rejected");
  ok("HMAC-SHA256 webhook signature verification");

  console.log();
}

async function testValidators() {
  console.log("=== Validators (Module 1, 2, 4, 5) ===");

  const goodIssue = v.issueCertificateSchema.validate({ studentId: "507f1f77bcf86cd799439011", leavingDate: "2026-06-30", reasonForLeaving: "Family relocation" });
  assert.strictEqual(goodIssue.error, undefined, "valid issue payload");
  const badIssue = v.issueCertificateSchema.validate({ studentId: "not-an-id", leavingDate: "x", reasonForLeaving: "" });
  assert.ok(badIssue.error, "invalid issue payload rejected");
  ok("certificate issue schema");

  const goodPromote = v.promoteBulkSchema.validate({
    sourceClassId: "507f1f77bcf86cd799439011",
    academicYear: "2026-2027",
    studentIds: ["507f1f77bcf86cd799439011", "507f1f77bcf86cd799439012"],
    promotionType: "repeater",
  });
  assert.strictEqual(goodPromote.error, undefined);
  const badPromote = v.promoteBulkSchema.validate({ sourceClassId: "x", academicYear: "", studentIds: [] });
  assert.ok(badPromote.error, "invalid promote payload rejected");
  ok("bulk promotion schema");

  const goodWebhook = v.onebillPaymentSchema.validate({ consumerNumber: "0001000000101", amount: 500, transactionRef: "T1", foo: "ignored" });
  assert.strictEqual(goodWebhook.error, undefined, "unknown provider fields allowed");
  const badWebhook = v.onebillPaymentSchema.validate({ consumerNumber: "", amount: 0 });
  assert.ok(badWebhook.error, "invalid webhook payload rejected");
  ok("1bill webhook schema");

  const goodPush = v.admsPushSchema.validate({ deviceId: "ZK-01", biometricId: "104", timestamp: "2026-08-17T08:00:00Z" });
  assert.strictEqual(goodPush.error, undefined);
  const goodBatch = v.admsPushSchema.validate({ deviceId: "ZK-01", punches: [{ biometricId: "104", timestamp: "2026-08-17T08:00:00Z" }] });
  assert.strictEqual(goodBatch.error, undefined);
  const badPush = v.admsPushSchema.validate({ deviceId: "ZK-01" }); // neither biometricId nor punches
  assert.ok(badPush.error, "push without identity rejected");
  ok("ADMS push schema");

  console.log();
}

async function testPermissions() {
  console.log("=== Permission matrix (Module 6) ===");

  assert.strictEqual(hasPermission("admin", PERMISSIONS.certificates_issue), true);
  assert.strictEqual(hasPermission("principal", PERMISSIONS.academics_promote), true);
  assert.strictEqual(hasPermission("teacher", PERMISSIONS.certificates_issue), false);
  assert.strictEqual(hasPermission("teacher", PERMISSIONS.attendance_manage), true);
  assert.strictEqual(hasPermission("student", PERMISSIONS.payments_manage), false);
  assert.strictEqual(hasPermission("superadmin", PERMISSIONS.biometric_manage), true);
  ok("role → permission expectations hold");

  console.log();
}

async function testQr() {
  console.log("=== Certificate QR (Module 1) ===");
  const dataUrl = await QRCode.toDataURL("http://localhost:5173/verify/certificate/abc123", { width: 120, margin: 1 });
  assert.ok(dataUrl.startsWith("data:image/png;base64,"), "QR generates a PNG data URL");
  ok("QR data URL generation");
  console.log();
}

(async () => {
  try {
    await testPaymentService();
    await testValidators();
    await testPermissions();
    await testQr();
    console.log(`🎉 ALL ${passed} COMMERCIAL UNIT TESTS PASSED`);
  } catch (err) {
    console.error("❌ Test failed:", err.message);
    process.exit(1);
  }
})();
