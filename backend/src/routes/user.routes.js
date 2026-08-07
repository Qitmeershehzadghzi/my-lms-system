const express = require("express");
const router = express.Router();
const user = require("../controllers/user.controller");
const { allowRoles } = require("../middlewares/role.middleware");
const validate = require("../middlewares/validate.middleware");
const { createUserSchema, updateUserSchema } = require("../validators/user.validator");

router.post("/", allowRoles("admin", "principal", "superadmin"), validate(createUserSchema), user.createUser);
router.get("/", allowRoles("admin", "principal", "teacher", "superadmin"), user.getUsers);
router.get("/:id", allowRoles("admin", "principal", "teacher", "superadmin"), user.getUserById);
router.put("/:id", allowRoles("admin", "principal", "superadmin"), validate(updateUserSchema), user.updateUser);
router.delete("/:id", allowRoles("admin", "principal", "superadmin"), user.deleteUser);

module.exports = router;
