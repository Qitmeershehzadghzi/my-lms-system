const express = require("express");
const router = express.Router();
const parent = require("../controllers/parent.controller");
const { allowRoles } = require("../middlewares/role.middleware");
const validate = require("../middlewares/validate.middleware");
const { createParentSchema, updateParentSchema, resetPasswordSchema } = require("../validators/user.validator");

router.get("/", allowRoles("admin", "principal", "superadmin"), parent.getParents);
router.get("/:id", allowRoles("admin", "principal", "parent", "superadmin"), parent.getParent);
router.get("/:id/children", allowRoles("admin", "principal", "parent", "superadmin"), parent.childrenOf);
router.get("/:id/id-card", allowRoles("admin", "principal", "parent", "superadmin"), parent.getParentIdCard);

router.post("/", allowRoles("admin", "principal", "superadmin"), validate(createParentSchema), parent.createParent);
router.put("/:id/reset-password", allowRoles("admin", "principal", "superadmin"), validate(resetPasswordSchema), parent.resetParentPassword);
router.put("/:id", allowRoles("admin", "principal", "superadmin"), validate(updateParentSchema), parent.updateParent);
router.delete("/:id", allowRoles("admin", "principal", "superadmin"), parent.deleteParent);

module.exports = router;
