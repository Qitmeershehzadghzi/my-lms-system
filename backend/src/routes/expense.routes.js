const express = require("express");
const router = express.Router();
const expenseController = require("../controllers/expense.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", expenseController.getExpenses);
router.get("/summary", expenseController.getExpenseSummary);
router.post("/", allowRoles("superadmin", "admin", "principal"), expenseController.createExpense);
router.put("/:id", allowRoles("superadmin", "admin", "principal"), expenseController.updateExpense);
router.delete("/:id", allowRoles("superadmin", "admin", "principal"), expenseController.deleteExpense);

module.exports = router;
