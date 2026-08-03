const express = require("express");
const router = express.Router();
const { register, login, getMe, logout, updateProfile } = require("../controllers/auth.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.post("/register", protect, restrictTo("superadmin", "admin", "principal"), register);
router.post("/login", login);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);
router.put("/me", protect, updateProfile);
router.patch("/me", protect, updateProfile);

module.exports = router;
