const express = require("express");
const router = express.Router();
const settingsController = require("../controllers/settings.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", settingsController.getSettings);
router.put("/", allowRoles("superadmin", "admin", "principal"), settingsController.updateSettings);

module.exports = router;
