/** Small formatting helpers shared across pages. */

/** e.g. 2026-08-01 → "01 Aug 2026" */
export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

/** e.g. "2026-08" → "August 2026" */
export const formatMonth = (iso) =>
  new Date(iso + "-01").toLocaleDateString("en-GB", { month: "long", year: "numeric" });

/** e.g. 420 → "420 KB", 2048 → "2.0 MB" */
export const formatSize = (kb) => (kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);

/** e.g. 1250 → "$1,250.00" */
export const formatMoney = (amount) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount ?? 0);

/** e.g. "Ava Thompson" → "AT" */
export const initials = (name) =>
  name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

/** e.g. 1 → "Mon" (ISO weekday: Mon=1 … Sun=7) */
export const weekdayShort = (isoDay) => {
  const days = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return days[isoDay] ?? "";
};
