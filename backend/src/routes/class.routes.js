const express = require("express");
const router = express.Router();
const classController = require("../controllers/class.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", classController.getClasses);
router.get("/:id", classController.getClassById);
router.get("/:id/roster", classController.getClassRoster);

router.post("/", allowRoles("superadmin", "admin", "principal"), classController.createClass);
router.put("/:id", allowRoles("superadmin", "admin", "principal"), classController.updateClass);
router.delete("/:id", allowRoles("superadmin", "admin", "principal"), classController.deleteClass);

module.exports = router;
