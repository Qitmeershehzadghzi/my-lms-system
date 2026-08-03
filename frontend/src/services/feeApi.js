/**
 * Fee API — fee records, payment history and online payments.
 */
import { apiFetch } from "./apiClient";

/** All fee rows for a student (one per term). */
export async function forStudent(studentId) {
  return apiFetch(`/fees/for-student/${studentId}`);
}

/** Payment — records a payment against a fee row. */
export async function payFee(feeId, amount, method = "Card") {
  return apiFetch(`/fees/${feeId}/pay`, {
    method: "POST",
    body: JSON.stringify({ amount, method }),
  });
}

/** Summarizes fee rows into a single status object. */
export function summarize(feeRows) {
  const total = feeRows.reduce((s, f) => s + f.amount, 0);
  const paid = feeRows.reduce((s, f) => s + f.paid, 0);
  const due = Math.max(0, total - paid);
  const status = due === 0 ? "paid" : feeRows.some((f) => f.paid > 0) ? "partial" : "due";
  return { total, paid, due, status, count: feeRows.length };
}
