const express = require("express");
const router = express.Router();
const weakTopicController = require("../controllers/weakTopic.controller");
const { allowRoles } = require("../middlewares/role.middleware");

// Student — own report.
router.get("/mine", allowRoles("student"), weakTopicController.getMyReport);

// Parent — report of one of their linked children.
router.get("/child/:studentId", allowRoles("parent"), weakTopicController.getChildReport);

// Staff — any student in scope.
router.get("/student/:studentId", allowRoles("superadmin", "admin", "principal", "teacher"), weakTopicController.getStudentReport);
router.post("/student/:studentId/generate", allowRoles("superadmin", "admin", "principal", "teacher"), weakTopicController.generateReport);

// Staff — whole-class weakness overview.
router.get("/class/:classId", allowRoles("superadmin", "admin", "principal", "teacher"), weakTopicController.getClassOverview);

module.exports = router;
