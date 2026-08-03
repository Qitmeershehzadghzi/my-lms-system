const express = require("express");
const router = express.Router();
const {
  threadsForParent,
  messagesForThread,
  sendMessage,
  markThreadRead,
} = require("../controllers/message.controller");
const { protect } = require("../middlewares/auth.middleware");

router.get("/threads/for-parent/:parentId", protect, threadsForParent);
router.get("/thread/:threadId", protect, messagesForThread);
router.post("/", protect, sendMessage);
router.put("/thread/:threadId/read", protect, markThreadRead);

module.exports = router;
