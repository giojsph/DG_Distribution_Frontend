import api from "../lib/api";

/**
 * Submit today's daily report. Agent-only, one per calendar day — the
 * backend 409s if a report already exists for the given date, and there
 * is deliberately no edit/update endpoint (reports are locked once
 * submitted; only an admin can add a review on top).
 */
export async function submitDailyReport({ reportDate, summary }) {
  const { data } = await api.post("/api/daily-report/", {
    report_date: reportDate,
    summary,
  });
  return data;
}

export async function getMyDailyReports() {
  const { data } = await api.get("/api/daily-report/mine");
  return data;
}

/** Admin-only. Lists reports across all agents, optionally filtered. */
export async function getAllDailyReports({ userId, status, from, to } = {}) {
  const { data } = await api.get("/api/daily-report/", {
    params: { user_id: userId, status, from, to },
  });
  return data;
}

/**
 * Admin-only. `status` is "VERIFIED" or "CORRECTED" — the backend
 * requires `adminRemarks` and `correctedSummary` when correcting, and
 * ignores them (or rejects, depending on how strict you want to be)
 * otherwise.
 */
export async function reviewDailyReport({ id, status, adminRemarks, correctedSummary }) {
  const { data } = await api.patch(`/api/daily-report/${id}/review`, {
    status,
    admin_remarks: adminRemarks,
    corrected_summary: correctedSummary,
  });
  return data;
}
