import api from "../lib/api";

/**
 * Agent-only. Month-to-date + daily performance per brand for one day
 * (defaults to today in Manila time). Response `data.rows` has one row per
 * brand × metric (`sales` | `calls` | `promo`), each with
 * `month_to_date` and `daily` blocks of `{ target, actual,
 * achievement_percentage }` (target/achievement are null when no target
 * has been set).
 */
export async function getMyPerformance({ date } = {}) {
  const { data } = await api.get("/api/performance/mine", {
    params: date ? { date } : undefined,
  });
  return data;
}

/**
 * Admin-only. Upsert one agent's target for one brand and period.
 * `periodDate` is YYYY-MM-DD; for MONTHLY it must be the first day of the
 * month. `sales` is an amount (max 2 decimals), `calls`/`promo` are
 * whole numbers.
 */
export async function setPerformanceTarget({ userId, brandId, period, periodDate, sales, calls, promo }) {
  const { data } = await api.put("/api/performance/targets", {
    user_id: userId,
    brand_id: brandId,
    period,
    period_date: periodDate,
    sales,
    calls,
    promo,
  });
  return data;
}
