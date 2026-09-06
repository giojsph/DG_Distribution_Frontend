import api from "../lib/api";

/**
 * Backend dashboard stats. As of the latest backend pull this now returns
 * a real aggregate payload — { data: { productCount, activeAgents,
 * warehouseUnits, lowStockProducts, monthlySales, monthlySalesCount,
 * assignedVisits, completedVisits } } — replacing the old single
 * "Active Product Count" field. DashboardPage.jsx hasn't been updated to
 * read the new shape yet (it still looks for the old key and falls back
 * to a client-computed total), so several of the dashboard's client-side
 * aggregations (low stock, assigned/completed visits) could be simplified
 * to use this endpoint directly instead.
 */
export async function getDashboardStats() {
  const { data } = await api.get("/api/stats");
  return data;
}
