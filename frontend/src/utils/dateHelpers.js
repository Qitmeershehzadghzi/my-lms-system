/** Returns an ISO date string offset by `days` from today. */
export function dateOffsetDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
