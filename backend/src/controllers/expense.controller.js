const Expense = require("../models/Expense");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");
const escapeRegex = require("../utils/escapeRegex");

const getExpenses = asyncHandler(async (req, res) => {
  const { category, startDate, endDate, paymentMethod, campusId, search } = req.query;
  const filter = { ...req.tenantFilter };

  if (category && category !== "all") filter.category = category;
  if (paymentMethod && paymentMethod !== "all") filter.paymentMethod = paymentMethod;
  if (campusId) filter.campusId = campusId;

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  if (search) {
    filter.$or = [
      { title: { $regex: escapeRegex(search), $options: "i" } },
      { paidTo: { $regex: escapeRegex(search), $options: "i" } },
      { referenceNo: { $regex: escapeRegex(search), $options: "i" } },
    ];
  }

  const expenses = await Expense.find(filter)
    .populate("recordedBy", "name email role")
    .sort({ date: -1 });

  return success(res, expenses, "Expenses fetched");
});

const getExpenseSummary = asyncHandler(async (req, res) => {
  const filter = { ...req.tenantFilter };
  const { campusId, startDate, endDate } = req.query;
  if (campusId) filter.campusId = campusId;
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  const expenses = await Expense.find(filter);

  let totalExpense = 0;
  const categoryBreakdown = {};

  expenses.forEach((e) => {
    totalExpense += e.amount || 0;
    categoryBreakdown[e.category] = (categoryBreakdown[e.category] || 0) + (e.amount || 0);
  });

  const categoryList = Object.entries(categoryBreakdown).map(([cat, amt]) => ({
    category: cat,
    total: amt,
    percentage: totalExpense > 0 ? Number(((amt / totalExpense) * 100).toFixed(1)) : 0,
  })).sort((a, b) => b.total - a.total);

  return success(
    res,
    {
      totalExpense,
      count: expenses.length,
      categories: categoryList,
    },
    "Expense summary generated"
  );
});

const createExpense = asyncHandler(async (req, res) => {
  const { title, category, amount, date, paymentMethod, paidTo, referenceNo, receiptUrl, remarks, campusId } = req.body;
  if (!title || amount === undefined || amount === null) {
    throw new ApiError(400, "title and amount are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const expense = await Expense.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    title,
    category: category || "Miscellaneous",
    amount: Number(amount),
    date: date ? new Date(date) : new Date(),
    paymentMethod: paymentMethod || "Cash",
    paidTo: paidTo || "",
    referenceNo: referenceNo || "",
    receiptUrl: receiptUrl || "",
    remarks: remarks || "",
    recordedBy: req.user.id,
  });

  const populated = await Expense.findById(expense._id).populate("recordedBy", "name email role");

  return success(res, populated, "Expense recorded successfully", 201);
});

const updateExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!expense) throw new ApiError(404, "Expense not found");

  const fields = ["title", "category", "amount", "date", "paymentMethod", "paidTo", "referenceNo", "receiptUrl", "remarks"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      if (f === "amount") expense[f] = Number(req.body[f]);
      else if (f === "date") expense[f] = new Date(req.body[f]);
      else expense[f] = req.body[f];
    }
  });

  await expense.save();
  const populated = await Expense.findById(expense._id).populate("recordedBy", "name email role");

  return success(res, populated, "Expense updated successfully");
});

const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!expense) throw new ApiError(404, "Expense not found");

  await Expense.deleteOne({ _id: expense._id });
  return success(res, { id: req.params.id }, "Expense deleted successfully");
});

module.exports = {
  getExpenses,
  getExpenseSummary,
  createExpense,
  updateExpense,
  deleteExpense,
};
