const express = require("express");
const router = express.Router();
const noticeController = require("../controllers/notice.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", noticeController.getNotices);
router.post("/", allowRoles("superadmin", "admin", "principal"), noticeController.createNotice);
router.put("/:id", allowRoles("superadmin", "admin", "principal"), noticeController.updateNotice);
router.delete("/:id", allowRoles("superadmin", "admin", "principal"), noticeController.deleteNotice);

module.exports = router;
