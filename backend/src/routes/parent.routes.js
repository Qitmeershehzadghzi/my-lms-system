const express = require("express");
const router = express.Router();
const { getUsers, getUserById, childrenOf } = require("../controllers/user.controller");
const { protect } = require("../middlewares/auth.middleware");
const { presetRole } = require("../middlewares/presetRole.middleware");

// admin-panel parentApi listing
router.get("/", protect, presetRole("parent"), getUsers);
// parentApi.getParent(id)
router.get("/:id", protect, getUserById);
// parentApi.childrenOf(parentId)
router.get("/:id/children", protect, childrenOf);

module.exports = router;
