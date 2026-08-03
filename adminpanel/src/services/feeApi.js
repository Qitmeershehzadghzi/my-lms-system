/** Fees resource — structure, collection, challans and due reports. */
import { apiPath, ok } from "./apiClient";
const FEES_BASE = apiPath("/fees");
import { classes, feeRecords, feeStructure, students, nextId } from "@/utils/seedData";
import { FEE_TERMS } from "@/utils/constants";
import { formatMoney, toISODate } from "@/utils/formatters";
const decorateStructure = (f) => ({
  ...f,
  className: classes.find((c) => c.id === f.classId)?.name ?? "—",
});
const decorateRecord = (r) => {
  const s = students.find((x) => x.id === r.studentId);
  return {
    ...r,
    studentName: s?.name ?? "Unknown",
    rollNo: s?.rollNo ?? "—",
    className: classes.find((c) => c.id === s?.classId)?.name ?? "—",
    balance: Math.max(0, r.total - r.paid),
  };
};
export const feeApi = {
  async getStructure() {
    return ok(feeStructure.map(decorateStructure), "Fee structure loaded");
  },
  async updateStructure(id, amount) {
    const idx = feeStructure.findIndex((f) => f.id === id);
    if (idx === -1) return ok(null, "Structure item not found");
    feeStructure[idx] = { ...feeStructure[idx], amount };
    return ok(feeStructure[idx], "Fee amount updated");
  },
  async getRecords(filters) {
    let list = feeRecords.map(decorateRecord);
    if (filters?.classId && filters.classId !== "all")
      list = list.filter(
        (r) => r.className === classes.find((c) => c.id === filters.classId)?.name,
      );
    if (filters?.term && filters.term !== "all") list = list.filter((r) => r.term === filters.term);
    if (filters?.status && filters.status !== "all")
      list = list.filter((r) => r.status === filters.status);
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (r) => r.studentName.toLowerCase().includes(q) || r.rollNo.toLowerCase().includes(q),
      );
    }
    list.sort((a, b) => b.balance - a.balance);
    return ok(list, "Fee records loaded");
  },
  /** Record a payment against a student's fee record. */
  async recordPayment(recordId, amount, method) {
    const idx = feeRecords.findIndex((r) => r.id === recordId);
    if (idx === -1) return ok(null, "Record not found");
    const rec = feeRecords[idx];
    const payment = {
      id: nextId("pay"),
      amount,
      date: toISODate(new Date()),
      method,
      reference: `CHL-${Math.floor(1000 + Math.random() * 9000)}`,
    };
    rec.payments.push(payment);
    rec.paid = Math.min(rec.total, rec.paid + amount);
    rec.status = rec.paid >= rec.total ? "paid" : rec.paid > 0 ? "partial" : "due";
    return ok(decorateRecord(rec), `Payment of ${formatMoney(amount)} recorded`);
  },
  /** Students with outstanding balances for due reports. */
  async getDueList(filters) {
    let list = feeRecords.filter((r) => r.paid < r.total).map(decorateRecord);
    if (filters?.classId && filters.classId !== "all")
      list = list.filter(
        (r) => r.className === classes.find((c) => c.id === filters.classId)?.name,
      );
    if (filters?.term && filters.term !== "all") list = list.filter((r) => r.term === filters.term);
    return ok(list, "Due list loaded");
  },
  /** Daily fee collection trend for the dashboard chart. */
  async getCollectionTrend(days = 7) {
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = toISODate(d);
      const amount = feeRecords.reduce(
        (sum, r) =>
          sum + r.payments.filter((p) => p.date === key).reduce((s, p) => s + p.amount, 0),
        0,
      );
      out.push({
        day: d.toLocaleDateString("en-GB", { weekday: "short" }),
        amount,
      });
    }
    return ok(out, "Collection trend loaded");
  },
  async getTermOptions() {
    return ok([...FEE_TERMS], "Terms loaded");
  },
};
