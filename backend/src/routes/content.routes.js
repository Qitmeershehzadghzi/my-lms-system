const express = require("express");
const router = express.Router();
const {
  uploadContent,
  forClass,
  forTeacher,
  getAllContent,
  updateContent,
  setApproval,
  deleteContent,
} = require("../controllers/content.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");
const upload = require("../middlewares/upload.middleware");

router.post("/", protect, restrictTo("teacher", "admin", "principal"), upload.single("file"), uploadContent);
router.get("/for-class/:classId", protect, forClass);
router.get("/for-teacher/:teacherId", protect, forTeacher);
router.get("/", protect, restrictTo("admin", "principal", "superadmin"), getAllContent);
router.put("/:id", protect, restrictTo("admin", "principal", "teacher"), updateContent); // contentApi.updateContent
router.put("/:id/approval", protect, restrictTo("admin", "principal"), setApproval);
router.delete("/:id", protect, restrictTo("admin", "principal", "teacher"), deleteContent);

module.exports = router;
