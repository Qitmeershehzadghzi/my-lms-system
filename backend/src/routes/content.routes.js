const express = require("express");
const router = express.Router();
const contentController = require("../controllers/content.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", contentController.getContent);
router.post("/", allowRoles("superadmin", "admin", "principal", "teacher"), contentController.createContent);
router.delete("/:id", allowRoles("superadmin", "admin", "principal", "teacher"), contentController.deleteContent);

module.exports = router;
