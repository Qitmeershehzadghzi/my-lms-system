const express = require("express");
const router = express.Router();
const timetableController = require("../controllers/timetable.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", timetableController.getTimetables);
router.get("/my", timetableController.getMyTimetable);

router.post("/", allowRoles("superadmin", "admin", "principal"), timetableController.createTimetable);
router.put("/:id", allowRoles("superadmin", "admin", "principal"), timetableController.updateTimetable);
router.delete("/:id", allowRoles("superadmin", "admin", "principal"), timetableController.deleteTimetable);

module.exports = router;
