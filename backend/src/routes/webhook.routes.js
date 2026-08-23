const express = require("express");
const router = express.Router();
const webhook = require("../controllers/webhook.controller");
const validate = require("../middlewares/validate.middleware");
const { onebillPaymentSchema } = require("../validators/commercial.validator");

// PUBLIC — provider → ERP payment reconciliation.
router.post("/1bill/payment-update", validate(onebillPaymentSchema), webhook.paymentUpdate);

// PUBLIC — Google Form / Sheet Live Auto-Sync Webhook per Campus
router.post("/admissions/:campusId", webhook.googleFormAdmission);

module.exports = router;
