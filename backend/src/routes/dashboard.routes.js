const express = require("express");
const router = express.Router();
const dashboard = require("../controllers/dashboard.controller");
const { allowRoles } = require("../middlewares/role.middleware");

// Role-aware single dashboard endpoint for every authenticated role.
router.get("/", allowRoles("superadmin", "admin", "principal", "teacher", "student", "parent"), dashboard.getDashboard);

module.exports = router;
