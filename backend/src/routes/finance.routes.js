const express = require("express");
const router = express.Router();
const financeController = require("../controllers/finance.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/overview", allowRoles("superadmin", "admin", "principal"), financeController.getFinancialOverview);

module.exports = router;
