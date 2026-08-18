const express = require("express");
const router = express.Router();
const webhook = require("../controllers/webhook.controller");
const validate = require("../middlewares/validate.middleware");
const { onebillPaymentSchema } = require("../validators/commercial.validator");

// PUBLIC — provider → ERP payment reconciliation. Authentication is the
// HMAC-SHA256 webhook signature (payment.service), not a JWT. The global JSON
// parser stashes the raw body on req.rawBody so the signature can be verified
// against the exact bytes sent by the provider.
router.post("/1bill/payment-update", validate(onebillPaymentSchema), webhook.paymentUpdate);

module.exports = router;
