const express = require("express");
const router = express.Router();
const { getQrIdentity } = require("../controllers/public.controller");

// Public QR-gate lookup — used by attendance scanning at school gates.
router.get("/qr/:code", getQrIdentity);

module.exports = router;
