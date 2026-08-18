const express = require("express");
const router = express.Router();
const payrollController = require("../controllers/payroll.controller");
const { allowRoles } = require("../middlewares/role.middleware");

// Salary structures (Configuration)
router.get("/structures", allowRoles("superadmin", "admin", "principal"), payrollController.getSalaryStructures);
router.post("/structures", allowRoles("superadmin", "admin", "principal"), payrollController.saveSalaryStructure);

// Monthly Payroll
router.post("/generate-bulk", allowRoles("superadmin", "admin", "principal"), payrollController.generateMonthlyPayroll);
router.get("/", allowRoles("superadmin", "admin", "principal"), payrollController.getPayroll);
router.put("/:id/pay", allowRoles("superadmin", "admin", "principal"), payrollController.paySalary);

// Staff Self-Service
router.get("/my-slips", payrollController.mySalarySlips);

module.exports = router;
