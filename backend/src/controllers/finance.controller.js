const FeeCollection = require("../models/FeeCollection");
const mongoose = require("mongoose");
const FeeChallan = require("../models/FeeChallan");
const Expense = require("../models/Expense");
const Payroll = require("../models/Payroll");
const Attendance = require("../models/Attendance");
const PromotionLog = require("../models/PromotionLog");
const LeavingCertificate = require("../models/LeavingCertificate");
const asyncHandler = require("../utils/asyncHandler");

/** Aggregations need real ObjectIds for $match — casts tenant filter values. */
const castIds = (filter) => {
  const out = { ...filter };
  if (out.schoolId) out.schoolId = mongoose.Types.ObjectId(out.schoolId);
  if (out.campusId) out.campusId = mongoose.Types.ObjectId(out.campusId);
  return out;
};
const { success } = require("../utils/apiResponse");

/**
 * Aggregates institutional financial data: Fee collections vs Outstanding dues,
 * Operating expenses vs Paid payroll, Net profit/loss, and 6-month cashflow history.
 */
const getFinancialOverview = asyncHandler(async (req, res) => {
  const filter = { ...req.tenantFilter };
  const { campusId, startDate, endDate } = req.query;
  if (campusId) filter.campusId = campusId;

  // Date bounds
  const dateFilter = {};
  if (startDate || endDate) {
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      dateFilter.$lte = e;
    }
  }

  // 1. Fee Inflow & Dues
  const collectionFilter = { ...filter };
  if (Object.keys(dateFilter).length > 0) collectionFilter.paymentDate = dateFilter;

  const [collections, challans, expenses, payrolls] = await Promise.all([
    FeeCollection.find(collectionFilter),
    FeeChallan.find(filter),
    Expense.find({ ...filter, ...(Object.keys(dateFilter).length > 0 ? { date: dateFilter } : {}) }),
    Payroll.find(filter),
  ]);

  const totalFeeCollected = collections.reduce((sum, c) => sum + (c.amountPaid || 0), 0);

  let totalChallanAssigned = 0;
  let totalChallanPaid = 0;
  let totalChallanDues = 0;

  challans.forEach((c) => {
    totalChallanAssigned += c.payableWithinDueDate || 0;
    totalChallanPaid += c.paidAmount || 0;
    if (c.status === "unpaid" || c.status === "partial") {
      totalChallanDues += (c.payableWithinDueDate || 0) - (c.paidAmount || 0);
    }
  });

  const totalInflow = totalFeeCollected;
  const collectionEfficiency = totalChallanAssigned > 0 ? Number(((totalChallanPaid / totalChallanAssigned) * 100).toFixed(1)) : 100;

  // 2. Outflow: Expenses + Paid Payroll
  const totalGeneralExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  const paidPayrolls = payrolls.filter((p) => p.status === "paid");
  const pendingPayrolls = payrolls.filter((p) => p.status === "pending");

  const totalPaidPayroll = paidPayrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0);
  const totalPendingPayroll = pendingPayrolls.reduce((sum, p) => sum + (p.netSalary || 0), 0);

  const totalOutflow = totalGeneralExpenses + totalPaidPayroll;
  const netProfit = totalInflow - totalOutflow;
  const profitMargin = totalInflow > 0 ? Number(((netProfit / totalInflow) * 100).toFixed(1)) : 0;

  // 3. Category-wise Expense Breakdown
  const expenseCategories = {};
  expenses.forEach((e) => {
    expenseCategories[e.category] = (expenseCategories[e.category] || 0) + (e.amount || 0);
  });
  if (totalPaidPayroll > 0) {
    expenseCategories["Staff Salaries"] = (expenseCategories["Staff Salaries"] || 0) + totalPaidPayroll;
  }

  const categoryList = Object.entries(expenseCategories).map(([cat, amt]) => ({
    name: cat,
    amount: amt,
    percentage: totalOutflow > 0 ? Number(((amt / totalOutflow) * 100).toFixed(1)) : 0,
  })).sort((a, b) => b.amount - a.amount);

  // 4. Monthly Inflow vs Outflow Trend (Last 6 Months)
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const trendMap = {};

  // Initialize last 6 months
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
    trendMap[key] = { month: key, inflow: 0, outflow: 0, profit: 0 };
  }

  // Populate Inflow
  collections.forEach((c) => {
    if (!c.paymentDate) return;
    const d = new Date(c.paymentDate);
    const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
    if (trendMap[key]) {
      trendMap[key].inflow += c.amountPaid || 0;
    }
  });

  // Populate Outflow
  expenses.forEach((e) => {
    if (!e.date) return;
    const d = new Date(e.date);
    const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
    if (trendMap[key]) {
      trendMap[key].outflow += e.amount || 0;
    }
  });

  paidPayrolls.forEach((p) => {
    const d = p.paymentDate ? new Date(p.paymentDate) : new Date(p.createdAt);
    const key = `${monthNames[d.getMonth()]} ${d.getFullYear().toString().slice(-2)}`;
    if (trendMap[key]) {
      trendMap[key].outflow += p.netSalary || 0;
    }
  });

  const cashflowTrend = Object.values(trendMap).map((t) => ({
    ...t,
    profit: t.inflow - t.outflow,
  }));

  // ── Commercial upgrade stats (Modules 1, 2, 4, 5) ───────────────────────
  const [totalDiscounts, onlineChallans, failedChallans, promotionCounts, certificatesIssued, attendanceSources] =
    await Promise.all([
      // Module 3 — total concessions granted on challans (reported separately
      // from collections so the ledger remains accurate).
      FeeChallan.aggregate([{ $match: castIds(filter) }, { $group: { _id: null, total: { $sum: "$concession.discountAmount" } } }]),
      // Module 4 — automated (online) payments.
      FeeChallan.find({ ...filter, "payment.provider": { $ne: "" } }).select("paidAmount status"),
      FeeChallan.find({ ...filter, "payment.attempts": { $gt: 0 }, status: { $ne: "paid" } }).select("payment"),
      // Module 2 — session-end promotion stats.
      PromotionLog.aggregate([
        { $match: castIds(filter) },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      // Module 1 — certificates issued.
      LeavingCertificate.countDocuments(filter),
      // Module 5 — attendance source split (biometric vs manual/QR).
      Attendance.aggregate([
        { $match: { ...castIds(filter), date: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } } },
        { $group: { _id: "$source", count: { $sum: 1 } } },
      ]),
    ]);

  const totalDiscountsAmount = totalDiscounts[0]?.total || 0;
  const onlinePayments = onlineChallans.reduce((sum, c) => sum + (c.paidAmount || 0), 0);
  const onlinePaymentCount = onlineChallans.length;
  const failedPaymentCount = failedChallans.length;
  const promotionStat = {};
  promotionCounts.forEach((p) => {
    promotionStat[p._id] = p.count;
  });
  const attendanceStat = {};
  attendanceSources.forEach((a) => {
    attendanceStat[a._id] = a.count;
  });

  return success(
    res,
    {
      inflow: {
        totalCollected: totalInflow,
        totalAssigned: totalChallanAssigned,
        outstandingDues: totalChallanDues,
        collectionEfficiency,
      },
      concessions: {
        totalDiscounts: totalDiscountsAmount,
        discountedChallans: 0, // computed below when needed
      },
      automatedPayments: {
        onlinePaymentCount,
        onlinePaymentAmount: onlinePayments,
        failedPaymentCount,
      },
      academics: {
        promoted: promotionStat["promoted"] || 0,
        repeaters: promotionStat["repeater"] || 0,
        failedPromotions: promotionStat["failed"] || 0,
      },
      certificates: { issued: certificatesIssued },
      attendance: {
        biometric: attendanceStat["biometric"] || 0,
        manual: (attendanceStat["manual"] || 0) + (attendanceStat["qr"] || 0) + (attendanceStat["import"] || 0),
        totalToday: Object.values(attendanceStat).reduce((s, n) => s + n, 0),
      },
      outflow: {
        totalOutflow,
        generalExpenses: totalGeneralExpenses,
        paidPayroll: totalPaidPayroll,
        pendingPayroll: totalPendingPayroll,
      },
      summary: {
        netProfit,
        profitMargin,
        status: netProfit >= 0 ? "Surplus / Profit" : "Deficit / Loss",
      },
      categoryBreakdown: categoryList,
      cashflowTrend,
    },
    "Financial report generated"
  );
});

module.exports = {
  getFinancialOverview,
};
