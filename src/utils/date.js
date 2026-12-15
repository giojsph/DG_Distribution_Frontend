/** Today as a YYYY-MM-DD string, in the browser's local calendar day. */
export function todayDateString() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * The backend stores date-only fields (visit_date, report_date) as
 * midnight UTC and matches them by exact equality — sending any other
 * time component won't match. Convert a YYYY-MM-DD string to that exact
 * shape.
 */
export function toMidnightUtcISOString(dateString) {
  return new Date(`${dateString}T00:00:00Z`).toISOString();
}

/**
 * Start and end of a Manila (UTC+8, no DST) calendar day for a YYYY-MM-DD
 * string. For period fields the backend compares against precise sale
 * timestamps (createdAt) — e.g. a quota counts sales with
 * `period_start <= createdAt <= period_end` — so a plain midnight-UTC end
 * date silently drops every sale made on the last day of the period.
 */
export function toManilaStartOfDayISOString(dateString) {
  return new Date(`${dateString}T00:00:00+08:00`).toISOString();
}

export function toManilaEndOfDayISOString(dateString) {
  return new Date(`${dateString}T23:59:59.999+08:00`).toISOString();
}

/** True if an ISO/Date value falls on the same UTC calendar day as a YYYY-MM-DD string. */
export function isSameUtcDate(value, dateString) {
  if (!value) return false;
  const d = new Date(value);
  if (isNaN(d.getTime())) return false;
  return d.toISOString().slice(0, 10) === dateString;
}

/**
 * End-of-day for a YYYY-MM-DD string, UTC. Used as the "to" bound on
 * report date-range filters — the backend compares against precise
 * timestamps (createdAt), so a plain midnight "to" would silently
 * exclude the entire last day of the range.
 */
export function toEndOfDayUtcISOString(dateString) {
  return new Date(`${dateString}T23:59:59.999Z`).toISOString();
}

/** { from, to } as YYYY-MM-DD strings for a named quick-filter preset. */
export function getDateRangePreset(preset) {
  const now = new Date();
  const todayStr = todayDateString();

  if (preset === "today") return { from: todayStr, to: todayStr };

  if (preset === "week") {
    const start = new Date(now);
    // Monday-start week.
    const dayOfWeek = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - dayOfWeek);
    return { from: toLocalDateString(start), to: todayStr };
  }

  if (preset === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: toLocalDateString(start), to: todayStr };
  }

  return { from: "", to: "" };
}

function toLocalDateString(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
