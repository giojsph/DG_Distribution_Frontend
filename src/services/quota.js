import api from "../lib/api";

/** Agent-only. Own quota periods with computed progress/status. */
export async function getMyQuotaProgress({ from, to } = {}) {
  const { data } = await api.get("/api/quota/mine", { params: { from, to } });
  return data;
}

/**
 * Admin-only. Sets (or updates, if the same period already exists for
 * this agent) a sales target for one agent over one period. Quotas can
 * only be assigned to USER-role accounts — the backend 403s for admins.
 */
export async function setQuota({ userId, periodStart, periodEnd, targetAmount }) {
  const { data } = await api.post("/api/quota/", {
    user_id: userId,
    period_start: periodStart,
    period_end: periodEnd,
    target_amount: targetAmount,
  });
  return data;
}

/** Admin-only. One agent's quota progress (same shape as getMyQuotaProgress). */
export async function getUserQuotaProgress(userId, { from, to } = {}) {
  const { data } = await api.get(`/api/quota/user/${userId}`, { params: { from, to } });
  return data;
}
