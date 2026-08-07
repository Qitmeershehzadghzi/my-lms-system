const express = require("express");
const router = express.Router();
const principal = require("../controllers/principal.controller");
const { allowRoles } = require("../middlewares/role.middleware");
const validate = require("../middlewares/validate.middleware");
const { createPrincipalSchema, updatePrincipalSchema } = require("../validators/school.validator");
const { resetPasswordSchema, statusSchema } = require("../validators/user.validator");

const MANAGER = allowRoles("admin", "superadmin");

router.post("/", MANAGER, validate(createPrincipalSchema), principal.createPrincipal);
router.get("/", MANAGER, principal.getPrincipals);
router.get("/:id", allowRoles("admin", "principal", "superadmin"), principal.getPrincipalById);
router.put("/:id", MANAGER, validate(updatePrincipalSchema), principal.updatePrincipal);
router.delete("/:id", MANAGER, principal.deletePrincipal);
router.put("/:id/status", MANAGER, validate(statusSchema), principal.setPrincipalStatus);
router.put("/:id/reset-password", MANAGER, validate(resetPasswordSchema), principal.resetPrincipalPassword);
router.get("/:id/id-card", allowRoles("admin", "principal", "superadmin"), principal.getPrincipalIdCard);

module.exports = router;
