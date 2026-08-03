import {
  PackageSearch,
  AlertTriangle,
  Truck,
  Clock,
  Users,
  DollarSign,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  MapPin,
  Camera,
  ChevronRight,
  Package,
  TrendingUp,
} from "lucide-react";
import clsx from "clsx";

/* ── KPI card data ─────────────────────────────────────── */

const KPI_DATA = [
  {
    label: "Total SKUs",
    value: "1,247",
    change: "+12",
    trend: "up",
    icon: PackageSearch,
    note: "active products",
  },
  {
    label: "Low Stock Items",
    value: "23",
    change: "+5",
    trend: "down",
    icon: AlertTriangle,
    note: "below threshold",
    alert: true,
  },
  {
    label: "Today's Deliveries",
    value: "38",
    change: "6 pending",
    trend: "neutral",
    icon: Truck,
    note: "across 4 routes",
  },
  {
    label: "Pending Transactions",
    value: "14",
    change: "-3",
    trend: "up",
    icon: Clock,
    note: "awaiting approval",
  },
  {
    label: "Active Agents",
    value: "12",
    change: "of 15",
    trend: "neutral",
    icon: Users,
    note: "currently in field",
  },
  {
    label: "Sales Today",
    value: "\u20B1 84,320",
    change: "+8.2%",
    trend: "up",
    icon: DollarSign,
    note: "vs yesterday",
  },
  {
    label: "Stock Movements",
    value: "67",
    change: "32 in / 35 out",
    trend: "neutral",
    icon: ArrowUpDown,
    note: "today's total",
  },
];

/* ── Recent inventory movements ────────────────────────── */

const INVENTORY_MOVEMENTS = [
  { sku: "DG-2847", product: "Premium Cooking Oil 1L", type: "IN", qty: 120, time: "14:22", user: "M. Santos" },
  { sku: "DG-1053", product: "All-Purpose Flour 25kg", type: "OUT", qty: 45, time: "14:08", user: "R. Cruz" },
  { sku: "DG-0891", product: "Soy Sauce 500ml", type: "OUT", qty: 200, time: "13:45", user: "A. Reyes" },
  { sku: "DG-3312", product: "Canned Sardines 155g", type: "IN", qty: 500, time: "13:20", user: "M. Santos" },
  { sku: "DG-0447", product: "Brown Sugar 1kg", type: "OUT", qty: 80, time: "12:55", user: "J. Lim" },
];

/* ── Low stock alerts ──────────────────────────────────── */

const LOW_STOCK = [
  { sku: "DG-0214", product: "Instant Noodles Chicken 55g", current: 18, threshold: 50, status: "critical" },
  { sku: "DG-1788", product: "Condensed Milk 300ml", current: 32, threshold: 60, status: "critical" },
  { sku: "DG-0561", product: "Vinegar 1L", current: 45, threshold: 80, status: "warning" },
  { sku: "DG-3090", product: "Cornstarch 250g", current: 54, threshold: 75, status: "warning" },
  { sku: "DG-0129", product: "Powdered Detergent 1kg", current: 67, threshold: 100, status: "warning" },
];

/* ── Agent activity ────────────────────────────────────── */

const AGENT_ACTIVITY = [
  { name: "R. Cruz", route: "Route A — Tondo", status: "active", stops: "8/12", lastPing: "2m ago" },
  { name: "A. Reyes", route: "Route B — Sampaloc", status: "active", stops: "5/10", lastPing: "5m ago" },
  { name: "J. Lim", route: "Route D — Sta. Cruz", status: "active", stops: "11/11", lastPing: "1m ago" },
  { name: "P. Garcia", route: "Route C — Quiapo", status: "idle", stops: "3/9", lastPing: "18m ago" },
];

/* ── Recent deliveries ─────────────────────────────────── */

const RECENT_DELIVERIES = [
  { id: "DEL-0892", customer: "Metro Mart — Tondo", items: 24, status: "delivered", time: "13:40", agent: "R. Cruz" },
  { id: "DEL-0891", customer: "Sunrise Sari-Sari", items: 8, status: "delivered", time: "13:15", agent: "A. Reyes" },
  { id: "DEL-0890", customer: "Golden Store QC", items: 15, status: "in-transit", time: "12:50", agent: "J. Lim" },
  { id: "DEL-0889", customer: "ABC Wholesale", items: 42, status: "pending", time: "12:30", agent: "P. Garcia" },
];

/* ── Component ─────────────────────────────────────────── */

export default function DashboardPage() {
  return (
    <div className="px-4 lg:px-6 py-5 space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
            Operations Overview
          </h2>
          <p className="text-sm text-silver-600 mt-0.5">
            Saturday, April 12, 2026
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select className="bg-brand-800 border border-silver-900/80 text-silver-400 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-silver-700">
            <option>Today</option>
            <option>This Week</option>
            <option>This Month</option>
          </select>
          <button className="px-3 py-1.5 bg-brand-800 border border-silver-900/80 text-silver-400 text-xs rounded-lg hover:border-silver-700 transition-colors">
            Export
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {KPI_DATA.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={clsx(
                "rounded-xl border p-3.5 transition-colors",
                kpi.alert
                  ? "bg-red-500/[0.04] border-red-500/20"
                  : "bg-brand-800/60 border-silver-900/60 hover:border-silver-800"
              )}
            >
              <div className="flex items-center justify-between mb-2.5">
                <Icon
                  className={clsx(
                    "w-4 h-4",
                    kpi.alert ? "text-red-400" : "text-silver-600"
                  )}
                  strokeWidth={1.5}
                />
                {kpi.trend === "up" && !kpi.alert && (
                  <span className="text-emerald-500 text-[10px] font-medium flex items-center gap-0.5">
                    <ArrowUp className="w-3 h-3" />
                    {kpi.change}
                  </span>
                )}
                {kpi.trend === "down" && (
                  <span className="text-red-400 text-[10px] font-medium flex items-center gap-0.5">
                    <ArrowDown className="w-3 h-3" />
                    {kpi.change}
                  </span>
                )}
                {kpi.trend === "neutral" && (
                  <span className="text-silver-600 text-[10px] font-medium">
                    {kpi.change}
                  </span>
                )}
              </div>
              <p
                className={clsx(
                  "text-xl font-bold tracking-tight",
                  kpi.alert ? "text-red-400" : "text-silver-200"
                )}
              >
                {kpi.value}
              </p>
              <p className="text-[11px] text-silver-600 mt-0.5">{kpi.label}</p>
              <p className="text-[10px] text-silver-700 mt-0.5">{kpi.note}</p>
            </div>
          );
        })}
      </div>

      {/* Main grid — two columns on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left column — 2/3 */}
        <div className="lg:col-span-2 space-y-4">
          {/* Recent Inventory Movements */}
          <DashboardPanel
            title="Recent Inventory Movement"
            icon={ArrowUpDown}
            action="View all"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] text-silver-600 uppercase tracking-wider">
                    <th className="pb-2.5 pr-4 font-medium">SKU</th>
                    <th className="pb-2.5 pr-4 font-medium">Product</th>
                    <th className="pb-2.5 pr-4 font-medium">Type</th>
                    <th className="pb-2.5 pr-4 font-medium text-right">Qty</th>
                    <th className="pb-2.5 pr-4 font-medium">By</th>
                    <th className="pb-2.5 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-silver-900/40">
                  {INVENTORY_MOVEMENTS.map((row) => (
                    <tr
                      key={row.sku + row.time}
                      className="text-silver-400 hover:bg-silver-900/20 transition-colors"
                    >
                      <td className="py-2.5 pr-4 font-mono text-xs text-silver-500">
                        {row.sku}
                      </td>
                      <td className="py-2.5 pr-4 text-silver-300 truncate max-w-[180px]">
                        {row.product}
                      </td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={clsx(
                            "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide",
                            row.type === "IN"
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-blue-500/10 text-blue-400"
                          )}
                        >
                          {row.type}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">
                        {row.qty}
                      </td>
                      <td className="py-2.5 pr-4 text-silver-500 text-xs">
                        {row.user}
                      </td>
                      <td className="py-2.5 text-right text-xs text-silver-600 tabular-nums">
                        {row.time}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DashboardPanel>

          {/* Recent Deliveries */}
          <DashboardPanel
            title="Latest Delivery Submissions"
            icon={Truck}
            action="View all"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] text-silver-600 uppercase tracking-wider">
                    <th className="pb-2.5 pr-4 font-medium">ID</th>
                    <th className="pb-2.5 pr-4 font-medium">Customer</th>
                    <th className="pb-2.5 pr-4 font-medium text-right">Items</th>
                    <th className="pb-2.5 pr-4 font-medium">Status</th>
                    <th className="pb-2.5 pr-4 font-medium">Agent</th>
                    <th className="pb-2.5 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-silver-900/40">
                  {RECENT_DELIVERIES.map((row) => (
                    <tr
                      key={row.id}
                      className="text-silver-400 hover:bg-silver-900/20 transition-colors"
                    >
                      <td className="py-2.5 pr-4 font-mono text-xs text-silver-500">
                        {row.id}
                      </td>
                      <td className="py-2.5 pr-4 text-silver-300 truncate max-w-[180px]">
                        {row.customer}
                      </td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">
                        {row.items}
                      </td>
                      <td className="py-2.5 pr-4">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="py-2.5 pr-4 text-silver-500 text-xs">
                        {row.agent}
                      </td>
                      <td className="py-2.5 text-right text-xs text-silver-600 tabular-nums">
                        {row.time}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DashboardPanel>

          {/* Transaction Summary + Stock Recommendation — side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <DashboardPanel
              title="Transaction Summary"
              icon={TrendingUp}
              compact
            >
              <div className="space-y-3">
                {[
                  { label: "Stock In", count: 32, color: "bg-emerald-500" },
                  { label: "Stock Out", count: 35, color: "bg-blue-500" },
                  { label: "Returns", count: 4, color: "bg-amber-500" },
                  { label: "Adjustments", count: 7, color: "bg-silver-500" },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-3">
                    <div
                      className={clsx(
                        "w-2 h-2 rounded-full shrink-0",
                        item.color
                      )}
                    />
                    <span className="text-sm text-silver-400 flex-1">
                      {item.label}
                    </span>
                    <span className="text-sm text-silver-300 font-medium tabular-nums">
                      {item.count}
                    </span>
                  </div>
                ))}
                <div className="pt-2.5 mt-1 border-t border-silver-900/40 flex items-center justify-between">
                  <span className="text-sm text-silver-500">Total</span>
                  <span className="text-sm text-silver-200 font-semibold tabular-nums">
                    78
                  </span>
                </div>
              </div>
            </DashboardPanel>

            <DashboardPanel
              title="Stock Recommendations"
              icon={Package}
              compact
            >
              <div className="space-y-2.5">
                {[
                  { product: "Instant Noodles Chicken", action: "Reorder", urgency: "high" },
                  { product: "Condensed Milk 300ml", action: "Reorder", urgency: "high" },
                  { product: "Vinegar 1L", action: "Restock soon", urgency: "medium" },
                  { product: "Cornstarch 250g", action: "Monitor", urgency: "low" },
                ].map((item) => (
                  <div
                    key={item.product}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="text-sm text-silver-400 truncate">
                      {item.product}
                    </span>
                    <span
                      className={clsx(
                        "text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0",
                        item.urgency === "high" &&
                          "bg-red-500/10 text-red-400",
                        item.urgency === "medium" &&
                          "bg-amber-500/10 text-amber-400",
                        item.urgency === "low" &&
                          "bg-silver-800 text-silver-500"
                      )}
                    >
                      {item.action}
                    </span>
                  </div>
                ))}
              </div>
            </DashboardPanel>
          </div>
        </div>

        {/* Right column — 1/3 */}
        <div className="space-y-4">
          {/* Low Stock Alerts */}
          <DashboardPanel
            title="Low Stock Alerts"
            icon={AlertTriangle}
            action="View all"
            headerAccent
          >
            <div className="space-y-2.5">
              {LOW_STOCK.map((item) => (
                <div
                  key={item.sku}
                  className="flex items-start gap-3 py-2 border-b border-silver-900/30 last:border-0 last:pb-0"
                >
                  <div
                    className={clsx(
                      "w-1.5 h-1.5 rounded-full mt-1.5 shrink-0",
                      item.status === "critical"
                        ? "bg-red-400"
                        : "bg-amber-400"
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-silver-300 truncate">
                      {item.product}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[11px] text-silver-600 font-mono">
                        {item.sku}
                      </span>
                      <span className="text-[11px] tabular-nums">
                        <span
                          className={clsx(
                            "font-semibold",
                            item.status === "critical"
                              ? "text-red-400"
                              : "text-amber-400"
                          )}
                        >
                          {item.current}
                        </span>
                        <span className="text-silver-700">
                          {" "}
                          / {item.threshold}
                        </span>
                      </span>
                    </div>
                    {/* Stock bar */}
                    <div className="mt-1.5 h-1 bg-brand-700 rounded-full overflow-hidden">
                      <div
                        className={clsx(
                          "h-full rounded-full",
                          item.status === "critical"
                            ? "bg-red-500/70"
                            : "bg-amber-500/70"
                        )}
                        style={{
                          width: `${(item.current / item.threshold) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </DashboardPanel>

          {/* Agent Route Activity */}
          <DashboardPanel
            title="Agent Activity"
            icon={MapPin}
            action="Track all"
          >
            <div className="space-y-3">
              {AGENT_ACTIVITY.map((agent) => (
                <div
                  key={agent.name}
                  className="flex items-start gap-3"
                >
                  <div className="w-7 h-7 rounded-full bg-brand-700 flex items-center justify-center shrink-0 ring-1 ring-silver-800/60">
                    <span className="text-[10px] text-silver-400 font-semibold">
                      {agent.name.charAt(0)}
                      {agent.name.split(" ")[1]?.charAt(0)}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm text-silver-300 font-medium truncate">
                        {agent.name}
                      </p>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div
                          className={clsx(
                            "w-1.5 h-1.5 rounded-full",
                            agent.status === "active"
                              ? "bg-emerald-400"
                              : "bg-silver-600"
                          )}
                        />
                        <span className="text-[10px] text-silver-600">
                          {agent.lastPing}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-silver-600 mt-0.5 truncate">
                      {agent.route}
                    </p>
                    <p className="text-[11px] text-silver-700 mt-0.5">
                      Stops: {agent.stops}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </DashboardPanel>

          {/* Recent field images */}
          <DashboardPanel
            title="Recent Field Uploads"
            icon={Camera}
            action="View all"
          >
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="aspect-square rounded-lg bg-brand-700 border border-silver-900/40 flex items-center justify-center"
                >
                  <Camera className="w-4 h-4 text-silver-800" />
                </div>
              ))}
            </div>
            <p className="text-[11px] text-silver-700 mt-2.5">
              6 images uploaded today by 3 agents
            </p>
          </DashboardPanel>
        </div>
      </div>
    </div>
  );
}

/* ── Reusable sub-components ───────────────────────────── */

function DashboardPanel({ title, icon: Icon, action, headerAccent, compact, children }) {
  return (
    <div className="rounded-xl border border-silver-900/60 bg-brand-800/40">
      <div className="flex items-center justify-between px-4 py-3 border-b border-silver-900/40">
        <div className="flex items-center gap-2">
          {Icon && (
            <Icon
              className={clsx(
                "w-4 h-4",
                headerAccent ? "text-gold-400" : "text-silver-600"
              )}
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
        {action && (
          <button className="text-[11px] text-silver-600 hover:text-silver-400 flex items-center gap-0.5 transition-colors">
            {action}
            <ChevronRight className="w-3 h-3" />
          </button>
        )}
      </div>
      <div className={compact ? "p-4" : "p-4"}>{children}</div>
    </div>
  );
}

function StatusBadge({ status }) {
  const config = {
    delivered: { label: "Delivered", className: "bg-emerald-500/10 text-emerald-400" },
    "in-transit": { label: "In Transit", className: "bg-blue-500/10 text-blue-400" },
    pending: { label: "Pending", className: "bg-amber-500/10 text-amber-400" },
    failed: { label: "Failed", className: "bg-red-500/10 text-red-400" },
  };
  const c = config[status] || config.pending;
  return (
    <span
      className={clsx(
        "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold",
        c.className
      )}
    >
      {c.label}
    </span>
  );
}
