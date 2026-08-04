const express = require("express");
const router = express.Router();
const { registerSchool, login, getMe, logout, updateProfile } = require("../controllers/auth.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.post("/register-school", registerSchool);
router.post("/login", login);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);
router.put("/me", protect, updateProfile);
router.patch("/me", protect, updateProfile);
// Kept as an alias for the already-shipped student/teacher/parent portal.
router.put("/update-profile", protect, updateProfile);

module.exports = router;
