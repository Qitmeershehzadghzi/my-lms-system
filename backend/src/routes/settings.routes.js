const express = require("express");
const router = express.Router();
const settingsController = require("../controllers/settings.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", settingsController.getSettings);
router.put("/", allowRoles("superadmin", "admin", "principal"), settingsController.updateSettings);

// Profile (self-service)
router.get("/profile", settingsController.getProfile);
router.put("/profile", settingsController.updateProfile);

// Admin-panel users (admin user management)
router.get("/admins", allowRoles("superadmin", "admin", "principal"), settingsController.getAdmins);
router.post("/admins", allowRoles("superadmin", "admin", "principal"), settingsController.addAdmin);
router.delete("/admins/:id", allowRoles("superadmin", "admin", "principal"), settingsController.removeAdmin);

// Academic years
router.get("/academic-years", allowRoles("superadmin", "admin", "principal"), settingsController.getAcademicYears);
router.put("/academic-years/:id/set-current", allowRoles("superadmin", "admin", "principal"), settingsController.setCurrentYear);

module.exports = router;
