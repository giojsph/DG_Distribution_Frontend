import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  PackageSearch,
  AlertTriangle,
  Users as UsersIcon,
  BadgePercent,
  MapPinned,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import clsx from "clsx";
import useAuth from "../hooks/useAuth";
import useDashboardStats from "../hooks/useDashboardStats";
import useProducts from "../hooks/useProducts";
import useUsers from "../hooks/useUsers";
import usePromos from "../hooks/usePromos";
import useStoreVisits from "../hooks/useStoreVisits";
import AgentRoutesPage from "./agent/AgentRoutesPage";

// No aggregate/reporting endpoint exists on the backend yet, so admin KPIs
// are derived client-side from the same list endpoints the management
// pages already use. This pulls the full catalog once to compute
// low/out-of-stock counts — fine at today's data volume; swap for a real
// aggregate endpoint if the catalog grows large enough for this to matter.
const WIDE_LIMIT = 1000;

export default function DashboardPage() {
  const { isAdmin } = useAuth();
  return isAdmin ? <AdminDashboard /> : <AgentRoutesPage />;
}

/* ── Admin dashboard — real data only ──────────────────── */

function AdminDashboard() {
  const statsQuery = useDashboardStats();
  const productsQuery = useProducts({ page: 1, limit: WIDE_LIMIT });
  const usersQuery = useUsers(1, 200);
  const promosQuery = usePromos();
  const visitsQuery = useStoreVisits();

  const products = productsQuery.data?.data ?? [];
  const productsTotal = Number(productsQuery.data?.meta?.total) || products.length;
  const productsLoaded = !productsQuery.isLoading && !productsQuery.isError;

  const stockStats = useMemo(() => {
    let low = 0;
    let out = 0;
    for (const p of products) {
      const stock = Number(p.stock ?? 0);
      const reorder = p.reorder_level;
      if (stock <= 0) out += 1;
      else if (reorder != null && stock <= Number(reorder)) low += 1;
    }
    return { low, out };
  }, [products]);

  const lowStockProducts = useMemo(() => {
    return products
      .filter((p) => {
        const stock = Number(p.stock ?? 0);
        const reorder = p.reorder_level;
        return stock <= 0 || (reorder != null && stock <= Number(reorder));
      })
      .sort((a, b) => Number(a.stock ?? 0) - Number(b.stock ?? 0))
      .slice(0, 6);
  }, [products]);

  const usersList =
    usersQuery.data?.users ?? usersQuery.data?.data ?? usersQuery.data?.items ?? [];
  const usersMeta =
    usersQuery.data?.meta ?? usersQuery.data?.pagination ?? usersQuery.data ?? {};
  const usersTotal = Number(usersMeta.total ?? usersMeta.totalItems) || usersList.length;

  const promos = promosQuery.data?.data ?? [];
  const activePromos = promos.filter((p) => p.isActive !== false).length;

  const visits = visitsQuery.data?.data ?? [];
  const visitStats = useMemo(() => {
    let notVisited = 0;
    let ongoing = 0;
    let completed = 0;
    for (const v of visits) {
      const s = String(v.status || "").toUpperCase();
      if (s === "ONGOING") ongoing += 1;
      else if (s === "VISITED") completed += 1;
      else notVisited += 1;
    }
    return { notVisited, ongoing, completed, total: visits.length };
  }, [visits]);

  const recentVisits = useMemo(
    () =>
      [...visits]
        .sort((a, b) => new Date(b.visit_date || 0) - new Date(a.visit_date || 0))
        .slice(0, 8),
    [visits]
  );

  const activeProductCount = statsQuery.data?.["Active Product Count"];

  const kpis = [
    {
      label: "Active Products",
      value: activeProductCount ?? (productsLoaded ? productsTotal : "…"),
      icon: PackageSearch,
    },
    {
      label: "Low Stock",
      value: productsQuery.isLoading ? "…" : stockStats.low,
      icon: AlertTriangle,
      alert: stockStats.low > 0,
    },
    {
      label: "Out of Stock",
      value: productsQuery.isLoading ? "…" : stockStats.out,
      icon: AlertTriangle,
      alert: stockStats.out > 0,
    },
    {
      label: "Users",
      value: usersQuery.isLoading ? "…" : usersTotal,
      icon: UsersIcon,
    },
    {
      label: "Active Promo Codes",
      value: promosQuery.isLoading ? "…" : activePromos,
      icon: BadgePercent,
    },
    {
      label: "Assigned Visits",
      value: visitsQuery.isLoading ? "…" : visitStats.total,
      icon: MapPinned,
    },
  ];

  return (
    <div className="px-4 lg:px-6 py-5 space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
          Operations Overview
        </h2>
        <p className="text-sm text-silver-600 mt-0.5">
          Live counts from products, users, promos, and assigned store visits.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} {...kpi} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left column — 2/3 */}
        <div className="lg:col-span-2">
          <DashboardPanel
            title="Recent Store Visitations"
            icon={MapPinned}
            actionTo="/store-visitations"
            actionLabel="View all"
          >
            {visitsQuery.isLoading ? (
              <TableSkeleton rows={5} />
            ) : visitsQuery.isError ? (
              <ErrorRow
                message={
                  visitsQuery.error?.response?.data?.message ||
                  "Failed to load store visits."
                }
              />
            ) : recentVisits.length === 0 ? (
              <EmptyRow message="No store visits assigned yet." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] text-silver-600 uppercase tracking-wider">
                      <th className="pb-2.5 pr-4 font-medium">Store</th>
                      <th className="pb-2.5 pr-4 font-medium">Owner</th>
                      <th className="pb-2.5 pr-4 font-medium">Visit date</th>
                      <th className="pb-2.5 pr-4 font-medium">Time spent</th>
                      <th className="pb-2.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-silver-900/40">
                    {recentVisits.map((v) => (
                      <tr
                        key={v.id}
                        className="text-silver-400 hover:bg-silver-900/20 transition-colors"
                      >
                        <td className="py-2.5 pr-4 text-silver-300 truncate max-w-[180px]">
                          {v.store_name || "—"}
                        </td>
                        <td className="py-2.5 pr-4 text-xs">{v.owner_name || "—"}</td>
                        <td className="py-2.5 pr-4 text-xs tabular-nums">
                          {formatDate(v.visit_date)}
                        </td>
                        <td className="py-2.5 pr-4 text-xs tabular-nums">
                          {v.stay_duration ? (
                            <span className="text-silver-300">{v.stay_duration}</span>
                          ) : String(v.status || "").toUpperCase() === "ONGOING" ? (
                            <span className="text-amber-400">In progress</span>
                          ) : (
                            <span className="text-silver-700">—</span>
                          )}
                        </td>
                        <td className="py-2.5">
                          <VisitStatusBadge status={v.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DashboardPanel>
        </div>

        {/* Right column — 1/3 */}
        <div className="space-y-4">
          <DashboardPanel title="Low Stock Alerts" icon={AlertTriangle} headerAccent>
            {productsQuery.isLoading ? (
              <TableSkeleton rows={4} />
            ) : productsQuery.isError ? (
              <ErrorRow
                message={
                  productsQuery.error?.response?.data?.message ||
                  "Failed to load products."
                }
              />
            ) : lowStockProducts.length === 0 ? (
              <EmptyRow message="Nothing below its reorder level right now." />
            ) : (
              <div className="space-y-2.5">
                {lowStockProducts.map((p) => {
                  const stock = Number(p.stock ?? 0);
                  const isOut = stock <= 0;
                  return (
                    <div
                      key={p.id}
                      className="flex items-start gap-3 py-2 border-b border-silver-900/30 last:border-0 last:pb-0"
                    >
                      <div
                        className={clsx(
                          "w-1.5 h-1.5 rounded-full mt-1.5 shrink-0",
                          isOut ? "bg-red-400" : "bg-amber-400"
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-silver-300 truncate">
                          {p.product_name}
                        </p>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[11px] text-silver-600">
                            {p.category_name || p.category || "—"}
                          </span>
                          <span className="text-[11px] tabular-nums">
                            <span
                              className={clsx(
                                "font-semibold",
                                isOut ? "text-red-400" : "text-amber-400"
                              )}
                            >
                              {stock}
                            </span>
                            <span className="text-silver-700">
                              {" "}
                              / {p.reorder_level ?? "—"}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </DashboardPanel>

          <DashboardPanel title="Visit Status" icon={MapPinned}>
            {visitsQuery.isLoading ? (
              <TableSkeleton rows={3} />
            ) : (
              <div className="space-y-2.5">
                <StatusRow label="Not visited" value={visitStats.notVisited} color="bg-silver-500" />
                <StatusRow label="Ongoing" value={visitStats.ongoing} color="bg-amber-500" />
                <StatusRow label="Completed" value={visitStats.completed} color="bg-emerald-500" />
              </div>
            )}
          </DashboardPanel>
        </div>
      </div>
    </div>
  );
}

/* ── Reusable sub-components ───────────────────────────── */

function KpiCard({ label, value, icon: Icon, alert }) {
  return (
    <div
      className={clsx(
        "rounded-xl border p-3.5 transition-colors",
        alert
          ? "bg-red-500/[0.04] border-red-500/20"
          : "bg-brand-800/60 border-silver-900/60 hover:border-silver-800"
      )}
    >
      {Icon && (
        <Icon
          className={clsx("w-4 h-4 mb-2.5", alert ? "text-red-400" : "text-silver-600")}
          strokeWidth={1.5}
        />
      )}
      <p
        className={clsx(
          "text-xl font-bold tracking-tight tabular-nums",
          alert ? "text-red-400" : "text-silver-200"
        )}
      >
        {value}
      </p>
      <p className="text-[11px] text-silver-600 mt-0.5">{label}</p>
    </div>
  );
}

function DashboardPanel({ title, icon: Icon, actionTo, actionLabel, headerAccent, children }) {
  return (
    <div className="rounded-xl border border-silver-900/60 bg-brand-800/40">
      <div className="flex items-center justify-between px-4 py-3 border-b border-silver-900/40">
        <div className="flex items-center gap-2">
          {Icon && (
            <Icon
              className={clsx("w-4 h-4", headerAccent ? "text-gold-400" : "text-silver-600")}
              strokeWidth={1.5}
            />
          )}
          <h3
            className={clsx(
              "text-sm font-medium",
              headerAccent ? "text-gold-400" : "text-silver-300"
            )}
          >
            {title}
          </h3>
        </div>
        {actionTo && (
          <Link
            to={actionTo}
            className="text-[11px] text-silver-600 hover:text-silver-400 flex items-center gap-0.5 transition-colors"
          >
            {actionLabel}
            <ChevronRight className="w-3 h-3" />
          </Link>
        )}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function VisitStatusBadge({ status }) {
  const s = String(status || "").toUpperCase();
  const palette =
    s === "VISITED"
      ? { dot: "bg-emerald-400", bg: "bg-emerald-500/10 text-emerald-400", label: "Completed" }
      : s === "ONGOING"
      ? { dot: "bg-amber-400", bg: "bg-amber-500/10 text-amber-400", label: "Ongoing" }
      : { dot: "bg-silver-600", bg: "bg-silver-900/60 text-silver-500", label: "Not visited" };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide",
        palette.bg
      )}
    >
      <span className={clsx("w-1.5 h-1.5 rounded-full", palette.dot)} />
      {palette.label}
    </span>
  );
}

function StatusRow({ label, value, color }) {
  return (
    <div className="flex items-center gap-3">
      <div className={clsx("w-2 h-2 rounded-full shrink-0", color)} />
      <span className="text-sm text-silver-400 flex-1">{label}</span>
      <span className="text-sm text-silver-300 font-medium tabular-nums">{value}</span>
    </div>
  );
}

function TableSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-2.5">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-4 rounded bg-silver-900/50 animate-pulse" />
      ))}
    </div>
  );
}

function ErrorRow({ message }) {
  return (
    <div className="flex items-start gap-2.5 text-sm text-red-400">
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
      <span>{message}</span>
    </div>
  );
}

function EmptyRow({ message }) {
  return <p className="text-sm text-silver-600 py-6 text-center">{message}</p>;
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
