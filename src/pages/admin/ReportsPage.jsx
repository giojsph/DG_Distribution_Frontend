import { useMemo, useState } from "react";
import {
  FileBarChart,
  DollarSign,
  Warehouse,
  Users as UsersIcon,
  AlertCircle,
  Download,
  Printer,
  Calendar,
  X,
} from "lucide-react";
import clsx from "clsx";
import SearchableSelect from "../../components/SearchableSelect";
import useUsers from "../../hooks/useUsers";
import useSalesReport from "../../hooks/useSalesReport";
import useInventoryReport from "../../hooks/useInventoryReport";
import useAgentPerformanceReport from "../../hooks/useAgentPerformanceReport";
import {
  downloadSalesReportCsv,
  downloadInventoryReportCsv,
  downloadAgentPerformanceReportCsv,
} from "../../services/report";
import { getDateRangePreset } from "../../utils/date";
import { formatCurrency, formatDateTime } from "../../utils/format";

const TABS = [
  { id: "sales", label: "Sales", icon: DollarSign },
  { id: "inventory", label: "Inventory", icon: Warehouse },
  { id: "agents", label: "Agent Performance", icon: UsersIcon },
];

/**
 * Reports are filter-first per CLAUDE.md: pick a report, narrow it down,
 * then look at results. Export (CSV) and Print sit next to the filters on
 * every tab, both carrying whatever filters are currently active.
 */
export default function ReportsPage() {
  const [tab, setTab] = useState("sales");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [agentFilter, setAgentFilter] = useState("");

  const usersQuery = useUsers(1, 200);
  const agentOptions = useMemo(() => {
    const list = usersQuery.data?.users ?? usersQuery.data?.data ?? usersQuery.data?.items ?? [];
    return list
      .filter((u) => String(u.role || "").toUpperCase() === "USER")
      .map((u) => ({ value: u.id, label: u.name || u.email || "—" }));
  }, [usersQuery.data]);

  const applyPreset = (preset) => {
    const range = getDateRangePreset(preset);
    setFrom(range.from);
    setTo(range.to);
  };

  const clearFilters = () => {
    setFrom("");
    setTo("");
    setAgentFilter("");
  };

  const hasDateFilters = tab !== "inventory";
  const hasAgentFilter = tab !== "inventory";
  const filtersActive = (hasDateFilters && (from || to)) || (hasAgentFilter && agentFilter);

  const openPrint = () => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (agentFilter) params.set("user_id", agentFilter);
    window.open(`/reports/print/${tab}?${params.toString()}`, "_blank", "noopener");
  };

  const downloadCsv = () => {
    if (tab === "sales") downloadSalesReportCsv({ from, to, userId: agentFilter || undefined });
    else if (tab === "inventory") downloadInventoryReportCsv();
    else downloadAgentPerformanceReportCsv({ from, to, userId: agentFilter || undefined });
  };

  return (
    <div className="px-4 lg:px-6 py-5 space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-silver-200 tracking-tight">Reports</h2>
        <p className="text-sm text-silver-600 mt-0.5">
          Sales, inventory, and agent performance — export or print any view.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-silver-900/60">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={clsx(
                "inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors",
                active
                  ? "border-gold-400 text-gold-400"
                  : "border-transparent text-silver-500 hover:text-silver-300"
              )}
            >
              <Icon className="w-4 h-4" strokeWidth={1.75} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2 flex-wrap">
        {hasDateFilters && (
          <>
            <div className="flex items-center gap-1 p-1 rounded-lg border border-silver-900/80 bg-brand-900/40">
              {[
                { id: "today", label: "Today" },
                { id: "week", label: "This week" },
                { id: "month", label: "This month" },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className="px-2.5 py-1 rounded-md text-xs font-medium text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="rounded-lg border bg-brand-900/60 pl-8 pr-2.5 py-1.5 text-xs text-silver-200 cursor-pointer border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 [color-scheme:dark]"
              />
            </div>
            <span className="text-silver-700 text-xs">to</span>
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
              className="rounded-lg border bg-brand-900/60 px-2.5 py-1.5 text-xs text-silver-200 cursor-pointer border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 [color-scheme:dark]"
            />
          </>
        )}
        {hasAgentFilter && (
          <div className="w-52">
            <SearchableSelect
              value={agentFilter}
              onChange={setAgentFilter}
              options={agentOptions}
              placeholder="All agents"
              emptyText="No agents match"
            />
          </div>
        )}
        {filtersActive && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-silver-600 hover:text-silver-300 rounded-md transition-colors"
          >
            <X className="w-3 h-3" strokeWidth={2} />
            Clear
          </button>
        )}

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={downloadCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-silver-300 border border-silver-900/80 hover:border-silver-700 hover:bg-silver-900/40 transition-colors"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={2} />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openPrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-silver-300 border border-silver-900/80 hover:border-silver-700 hover:bg-silver-900/40 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" strokeWidth={2} />
            Print
          </button>
        </div>
      </div>

      {tab === "sales" && <SalesTab from={from} to={to} userId={agentFilter} />}
      {tab === "inventory" && <InventoryTab />}
      {tab === "agents" && <AgentsTab from={from} to={to} userId={agentFilter} />}
    </div>
  );
}

/* ── Sales tab ─────────────────────────────────────────── */

function SalesTab({ from, to, userId }) {
  const query = useSalesReport({ from: from || undefined, to: to || undefined, userId: userId || undefined });
  const summary = query.data?.data?.summary;
  const records = query.data?.data?.records ?? [];

  return (
    <div className="space-y-4">
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="Transactions" value={summary.transaction_count} />
          <KpiCard label="Gross sales" value={formatCurrency(summary.gross_sales)} />
          <KpiCard label="Discounts" value={formatCurrency(summary.discounts)} />
          <KpiCard label="Net sales" value={formatCurrency(summary.net_sales)} accent />
        </div>
      )}

      <ReportTable
        query={query}
        emptyMessage="No sales in this range."
        columns={["Date", "Agent", "Store", "Items", "Subtotal", "Discount", "Total", "Promo"]}
        rows={records.map((r) => [
          formatDateTime(r.createdAt),
          r.storeVisit?.user?.name || "—",
          r.storeVisit?.customer?.store_name || "—",
          (r.items ?? []).length,
          formatCurrency(r.subtotal_amount),
          formatCurrency(r.discount_amount),
          formatCurrency(r.total_amount),
          r.promoCode?.code || "—",
        ])}
      />
    </div>
  );
}

/* ── Inventory tab ─────────────────────────────────────── */

function InventoryTab() {
  const query = useInventoryReport();
  const summary = query.data?.data?.summary;
  const records = query.data?.data?.records ?? [];

  return (
    <div className="space-y-4">
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard label="Products" value={summary.product_count} />
          <KpiCard label="Warehouse units" value={summary.warehouse_units} />
          <KpiCard label="Low stock" value={summary.low_stock_count} warn={summary.low_stock_count > 0} />
          <KpiCard label="Out of stock" value={summary.out_of_stock_count} danger={summary.out_of_stock_count > 0} />
        </div>
      )}

      <ReportTable
        query={query}
        emptyMessage="No products found."
        columns={["Product", "Model", "Brand", "Warehouse qty", "Reorder at", "Store qty (all stores)"]}
        rows={records.map((r) => [
          r.product_name,
          r.model?.model_name || "—",
          r.model?.brand?.brand_name || "—",
          r.inventory?.quantity ?? 0,
          r.inventory?.reorder_level ?? "—",
          (r.storeInventory ?? []).reduce((sum, s) => sum + (s.quantity || 0), 0),
        ])}
      />
    </div>
  );
}

/* ── Agents tab ────────────────────────────────────────── */

function AgentsTab({ from, to, userId }) {
  const query = useAgentPerformanceReport({ from: from || undefined, to: to || undefined, userId: userId || undefined });
  const records = query.data?.data ?? [];

  const totals = useMemo(
    () => ({
      agents: records.length,
      sales: records.reduce((sum, r) => sum + (r.total_sales || 0), 0),
      visited: records.reduce((sum, r) => sum + (r.visited_stores || 0), 0),
    }),
    [records]
  );

  return (
    <div className="space-y-4">
      {records.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <KpiCard label="Agents" value={totals.agents} />
          <KpiCard label="Stores visited" value={totals.visited} />
          <KpiCard label="Total sales" value={formatCurrency(totals.sales)} accent />
        </div>
      )}

      <ReportTable
        query={query}
        emptyMessage="No agent activity in this range."
        columns={["Agent", "Assigned", "Visited", "Unvisited", "Reports", "Sales count", "Total sales"]}
        rows={records.map((r) => [
          r.name || r.email || "—",
          r.assigned_stores,
          r.visited_stores,
          r.unvisited_stores,
          r.reports_created,
          r.sales_count,
          formatCurrency(r.total_sales),
        ])}
      />
    </div>
  );
}

/* ── Shared bits ───────────────────────────────────────── */

function KpiCard({ label, value, accent, warn, danger }) {
  return (
    <div
      className={clsx(
        "rounded-xl border p-3.5",
        danger
          ? "bg-red-500/[0.04] border-red-500/20"
          : warn
          ? "bg-amber-500/[0.04] border-amber-500/20"
          : "bg-brand-800/60 border-silver-900/60"
      )}
    >
      <p
        className={clsx(
          "text-xl font-bold tracking-tight tabular-nums",
          danger ? "text-red-400" : warn ? "text-amber-400" : accent ? "text-gold-400" : "text-silver-200"
        )}
      >
        {value}
      </p>
      <p className="text-[11px] text-silver-600 mt-0.5">{label}</p>
    </div>
  );
}

function ReportTable({ query, columns, rows, emptyMessage }) {
  return (
    <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
              {columns.map((c, i) => (
                <th
                  key={c}
                  className={clsx("px-5 py-2.5 font-semibold", i > 0 && "text-right")}
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {query.isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-t border-silver-900/30">
                  {columns.map((c, j) => (
                    <td key={j} className="px-5 py-3">
                      <div
                        className={clsx(
                          "h-3 rounded bg-silver-900/50 animate-pulse",
                          j === 0 ? "w-32" : "w-12 ml-auto"
                        )}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : query.isError ? (
              <tr>
                <td colSpan={columns.length} className="px-5 py-10">
                  <div className="flex items-start gap-2.5 text-sm text-red-400">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                    <span>{query.error?.response?.data?.message || "Failed to load report."}</span>
                  </div>
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-5 py-12 text-center text-sm text-silver-600">
                  <FileBarChart className="w-6 h-6 text-silver-700 mx-auto mb-2" strokeWidth={1.25} />
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr key={i} className="border-t border-silver-900/30 hover:bg-brand-900/20 transition-colors">
                  {row.map((cell, j) => (
                    <td
                      key={j}
                      className={clsx(
                        "px-5 py-3 text-[13px]",
                        j === 0 ? "text-silver-300" : "text-silver-400 text-right tabular-nums"
                      )}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

