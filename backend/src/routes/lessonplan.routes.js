const express = require("express");
const router = express.Router();
const { forTeacher, createPlan } = require("../controllers/lessonplan.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.get("/for-teacher/:teacherId", protect, forTeacher);
router.post("/", protect, restrictTo("teacher"), createPlan);

module.exports = router;
