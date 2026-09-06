import api from "../lib/api";

export async function getSalesReport({ from, to, userId } = {}) {
  const { data } = await api.get("/api/reports/sales", {
    params: { from, to, user_id: userId },
  });
  return data; // { data: { summary, records } }
}

export async function getInventoryReport() {
  const { data } = await api.get("/api/reports/inventory");
  return data; // { data: { summary, records } }
}

export async function getAgentPerformanceReport({ from, to, userId } = {}) {
  const { data } = await api.get("/api/reports/agents", {
    params: { from, to, user_id: userId },
  });
  return data; // { data: [...] } — no summary wrapper, unlike the other two
}

/**
 * Triggers a browser download of a report as CSV. Can't just link/navigate
 * to the endpoint — it requires a Bearer token the browser won't attach to
 * a plain navigation — so we fetch it as a blob (auth header included via
 * the shared axios instance) and hand the browser a temporary object URL.
 */
async function downloadCsv(url, params, filename) {
  const response = await api.get(url, {
    params: { ...params, format: "csv" },
    responseType: "blob",
  });
  const blobUrl = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(blobUrl);
}

export function downloadSalesReportCsv({ from, to, userId } = {}) {
  return downloadCsv("/api/reports/sales", { from, to, user_id: userId }, "sales-report.csv");
}

export function downloadInventoryReportCsv() {
  return downloadCsv("/api/reports/inventory", {}, "inventory-report.csv");
}

export function downloadAgentPerformanceReportCsv({ from, to, userId } = {}) {
  return downloadCsv("/api/reports/agents", { from, to, user_id: userId }, "agent-performance-report.csv");
}
