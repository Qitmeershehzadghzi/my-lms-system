const express = require("express");
const router = express.Router();
const certificate = require("../controllers/certificate.controller");

// PUBLIC — anyone with the QR code can verify a certificate's genuineness by
// its security hash. Returns only display-safe data (no internal IDs).
router.get("/verify/:hash", certificate.verifyCertificate);

module.exports = router;
