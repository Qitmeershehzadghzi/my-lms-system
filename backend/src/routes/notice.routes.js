const express = require("express");
const router = express.Router();
const { getAllNotices, forClass, postNotice, updateNotice, deleteNotice } = require("../controllers/notice.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.get("/", protect, getAllNotices);
router.get("/for-class/:classId", protect, forClass);
router.post("/", protect, restrictTo("admin", "principal", "teacher", "superadmin"), postNotice);
router.put("/:id", protect, restrictTo("admin", "principal", "teacher", "superadmin"), updateNotice); // noticeApi.updateNotice (edit + pin toggle)
router.delete("/:id", protect, restrictTo("admin", "principal", "superadmin"), deleteNotice);

module.exports = router;
