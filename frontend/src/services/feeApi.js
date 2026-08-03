/**
 * Fee API — fee records, payment history and mock online payments.
 * Mock data today; endpoints will live under `${API_BASE_URL}/fees`.
 */
import { apiPath, ok } from "./apiClient";
import { fees } from "@/utils/mockData";

const FEES_BASE = apiPath("/fees");

/** All fee rows for a student (one per term). */
export async function forStudent(studentId) {
  return ok(fees.filter((f) => f.studentId === studentId));
}

/** Mock payment — records a payment against a fee row. */
export async function payFee(feeId, amount, method = "Card") {
  const fee = fees.find((f) => f.id === feeId);
  if (!fee) return { success: false, data: null, message: "Fee record not found" };
  const payment = {
    date: new Date().toISOString().slice(0, 10),
    amount: Math.min(amount, fee.amount - fee.paid),
    method,
  };
  fee.paid += payment.amount;
  fee.status = fee.paid >= fee.amount ? "paid" : "partial";
  fee.payments.push(payment);
  return ok(fee, "Payment recorded");
}

/** Summarizes fee rows into a single status object. */
export function summarize(feeRows) {
  const total = feeRows.reduce((s, f) => s + f.amount, 0);
  const paid = feeRows.reduce((s, f) => s + f.paid, 0);
  const due = Math.max(0, total - paid);
  const status = due === 0 ? "paid" : feeRows.some((f) => f.paid > 0) ? "partial" : "due";
  return { total, paid, due, status, count: feeRows.length };
}
