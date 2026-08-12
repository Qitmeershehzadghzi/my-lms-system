const express = require("express");
const router = express.Router();
const messageController = require("../controllers/message.controller");

// Thread-style conversations (parent ↔ teacher).
router.get("/threads", messageController.getThreads);
router.get("/threads/for-parent/:parentId", messageController.getThreadsForParent);
router.get("/thread/:otherUserId", messageController.getThreadMessages);
router.put("/thread/:otherUserId/read", messageController.markThreadRead);
router.get("/contacts", messageController.getContacts);

// Flat message endpoints (existing contract).
router.get("/", messageController.getMessages);
router.post("/", messageController.sendMessage);
router.put("/:id/read", messageController.markAsRead);

module.exports = router;
