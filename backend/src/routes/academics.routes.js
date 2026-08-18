const express = require("express");
const router = express.Router();
const academics = require("../controllers/academics.controller");
const { allowRoles } = require("../middlewares/role.middleware");
const { requirePermission, PERMISSIONS } = require("../middlewares/permission.middleware");
const validate = require("../middlewares/validate.middleware");
const { promoteBulkSchema } = require("../validators/commercial.validator");

const MANAGER = allowRoles("superadmin", "admin", "principal");

// Session-end bulk promotion wizard.
router.post("/promote-bulk", MANAGER, requirePermission(PERMISSIONS.academics_promote), validate(promoteBulkSchema), academics.promoteBulk);

// Promotion history (tenant-scoped).
router.get("/promotions", MANAGER, academics.getPromotions);

module.exports = router;
