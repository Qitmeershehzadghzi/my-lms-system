const express = require("express");
const router = express.Router();
const lessonPlanController = require("../controllers/lessonPlan.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", lessonPlanController.getLessonPlans);
router.post("/", allowRoles("superadmin", "admin", "principal", "teacher"), lessonPlanController.createLessonPlan);
router.delete("/:id", allowRoles("superadmin", "admin", "principal", "teacher"), lessonPlanController.deleteLessonPlan);

module.exports = router;
