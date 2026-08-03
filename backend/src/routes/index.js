const express = require("express");
const router = express.Router();

router.use("/auth", require("./auth.routes"));
router.use("/schools", require("./school.routes"));
router.use("/users", require("./user.routes"));
router.use("/students", require("./student.routes"));
router.use("/teachers", require("./teacher.routes"));
router.use("/parents", require("./parent.routes"));
router.use("/staff", require("./staff.routes"));
router.use("/classes", require("./class.routes"));
router.use("/attendance", require("./attendance.routes"));
router.use("/content", require("./content.routes"));
router.use("/exams", require("./exam.routes"));
router.use("/homework", require("./homework.routes"));
router.use("/lesson-plans", require("./lessonplan.routes"));
router.use("/messages", require("./message.routes"));
router.use("/notices", require("./notice.routes"));
router.use("/timetable", require("./timetable.routes"));
router.use("/fees", require("./fee.routes"));
router.use("/settings", require("./settings.routes"));
router.use("/reports", require("./reports.routes"));

module.exports = router;
