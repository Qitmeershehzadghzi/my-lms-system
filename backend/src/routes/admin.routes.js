const express = require("express");
const router = express.Router();
const admin = require("../controllers/admin.controller");
const { protect } = require("../middlewares/auth.middleware");
const { allowRoles } = require("../middlewares/role.middleware");
const validate = require("../middlewares/validate.middleware");
const { approveAdminSchema, rejectAdminSchema } = require("../validators/admin.validator");

// Every endpoint here is superadmin-only.
router.use(protect, allowRoles("superadmin"));

router.get("/pending-approvals", admin.getPendingApprovals);
router.get("/admins", admin.getAdmins);
router.post("/approve", validate(approveAdminSchema), admin.approveAdmin);
router.post("/reject", validate(rejectAdminSchema), admin.rejectAdmin);

module.exports = router;
