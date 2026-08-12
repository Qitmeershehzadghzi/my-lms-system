/**
 * Normalizes any date input (YYYY-MM-DD string, ISO string, Date object, or undefined/null)
 * into a UTC Date object representing midnight (00:00:00.000Z) for that calendar date.
 */
function normalizeDate(d) {
  if (!d) {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0));
  }

  if (typeof d === "string") {
    const trimmed = d.trim();
    // Match "YYYY-MM-DD"
    const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const year = parseInt(match[1], 10);
      const month = parseInt(match[2], 10) - 1;
      const day = parseInt(match[3], 10);
      return new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
    }
  }

  const dt = new Date(d);
  if (isNaN(dt.getTime())) {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0));
  }

  return new Date(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate(), 0, 0, 0, 0));
}

/**
 * Returns a MongoDB query condition matching any date within the full 24-hour UTC window of the given day.
 * Example output: { $gte: 2026-08-09T00:00:00.000Z, $lte: 2026-08-09T23:59:59.999Z }
 */
function getDayRange(d) {
  const startOfDay = normalizeDate(d);
  const endOfDay = new Date(startOfDay);
  endOfDay.setUTCHours(23, 59, 59, 999);
  return { $gte: startOfDay, $lte: endOfDay };
}

module.exports = {
  normalizeDate,
  getDayRange,
};
