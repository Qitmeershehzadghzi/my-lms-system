const express = require("express");
const router = express.Router();
const { uploadImage, upload } = require("../controllers/upload.controller");

// Any authenticated user may upload their own photo; admins upload logos.
router.post("/", upload.single("file"), uploadImage);

module.exports = router;
