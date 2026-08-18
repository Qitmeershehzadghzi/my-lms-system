const express = require("express");
const router = express.Router();
const contentController = require("../controllers/content.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", contentController.getContent);
router.post("/", allowRoles("superadmin", "admin", "principal", "teacher"), contentController.createContent);
router.put("/:id", allowRoles("superadmin", "admin", "principal", "teacher"), contentController.updateContent);
router.put("/:id/approval", allowRoles("superadmin", "admin", "principal"), contentController.setContentApproval);
router.delete("/:id", allowRoles("superadmin", "admin", "principal", "teacher"), contentController.deleteContent);

module.exports = router;
