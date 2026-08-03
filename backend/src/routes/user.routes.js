const express = require("express");
const router = express.Router();
const {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  getUserQrImage,
  usersInClass,
  childrenOf,
} = require("../controllers/user.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.post("/", protect, restrictTo("admin", "principal", "superadmin"), createUser);
router.get("/", protect, getUsers); // filtered by ?role=student/teacher/parent/staff
router.get("/in-class/:classId", protect, usersInClass);
router.get("/:id", protect, getUserById);
router.get("/:id/qr-image", protect, getUserQrImage);
router.get("/:id/children", protect, childrenOf); // parentApi.childrenOf
router.put("/:id", protect, restrictTo("admin", "principal", "superadmin"), updateUser);
router.delete("/:id", protect, restrictTo("admin", "principal", "superadmin"), deleteUser);

module.exports = router;
