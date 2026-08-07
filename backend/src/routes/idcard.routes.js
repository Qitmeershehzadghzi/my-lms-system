const express = require("express");
const router = express.Router();
const idCardController = require("../controllers/idCard.controller");

// PDF route must be registered before the "/:userId?" catch-all.
router.get("/:userId/pdf", idCardController.getIdCardPdf);

router.get("/:userId?", idCardController.getIdCard);

module.exports = router;
