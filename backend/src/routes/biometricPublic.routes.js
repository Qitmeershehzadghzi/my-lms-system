const express = require("express");
const router = express.Router();
const biometric = require("../controllers/biometric.controller");
const validate = require("../middlewares/validate.middleware");
const { admsPushSchema } = require("../validators/commercial.validator");

// PUBLIC — attendance devices push punch data here (ADMS/ZKTeco style). The
// device is identified from the payload + database, and authenticated by its
// per-device authToken (or explicit BIOMETRIC_DEV_MODE fallback).
router.post("/adms/push", validate(admsPushSchema), biometric.admsPush);

module.exports = router;
