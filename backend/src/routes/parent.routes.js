const express = require("express");
const router = express.Router();
const { getUsers, getUserById, childrenOf, createUser, updateUser, deleteUser } = require("../controllers/user.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");
const { presetRole, presetBodyRole } = require("../middlewares/presetRole.middleware");

// admin-panel parentApi listing
router.get("/", protect, presetRole("parent"), getUsers);
// parentApi.getParent(id)
router.get("/:id", protect, getUserById);
// parentApi.childrenOf(parentId)
router.get("/:id/children", protect, childrenOf);

// Admin-panel parentApi.createParent / updateParent / deleteParent —
// the panel forms never send `role`, so pin it via presetBodyRole before
// reusing the shared user.controller CRUD handlers.
router.post("/", protect, restrictTo("admin", "principal", "superadmin"), presetBodyRole("parent"), createUser);
router.put("/:id", protect, restrictTo("admin", "principal", "superadmin"), updateUser);
router.delete("/:id", protect, restrictTo("admin", "principal", "superadmin"), deleteUser);

module.exports = router;
