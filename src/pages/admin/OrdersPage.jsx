import { Fragment, useMemo, useState } from "react";
import {
  ShoppingCart,
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Filter,
  X,
} from "lucide-react";
import clsx from "clsx";
import ConfirmDialog from "../../components/ConfirmDialog";
import DateInput from "../../components/DateInput";
import OrderStatusBadge from "../../components/OrderStatusBadge";
import Toast from "../../components/Toast";
import SearchableSelect from "../../components/SearchableSelect";
import useOrders from "../../hooks/useOrders";
import useUpdateOrderStatus from "../../hooks/useUpdateOrderStatus";
import useUsers from "../../hooks/useUsers";
import useCustomers from "../../hooks/useCustomers";
import { getDateRangePreset } from "../../utils/date";
import { ORDER_STATUSES, nextOrderStatus } from "../../utils/orderStatus";
import { formatCurrency, formatDateTime } from "../../utils/format";

const PAGE_SIZE = 25;

const DATE_PRESETS = [
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
];

/**
 * Admin view of the customer orders agents submit at each store visit:
 * what the app suggested vs. what the customer actually ordered, priced
 * at the unit price captured when the order was placed. The order lines
 * are immutable, but the fulfilment status (Open -> In transit ->
 * Delivered) is advanced here. Filters and paging are server-side.
 */
export default function OrdersPage() {
  const [page, setPage] = useState(1);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [userId, setUserId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [status, setStatus] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [pendingAdvance, setPendingAdvance] = useState(null); // { order, next }
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  // An inverted range would 400 on the server — hold the filter until the
  // dates are in order and say so inline.
  const rangeInvalid = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  const ordersQuery = useOrders({
    from: rangeInvalid ? "" : dateFrom,
    to: rangeInvalid ? "" : dateTo,
    userId,
    customerId,
    status,
    page,
    limit: PAGE_SIZE,
  });
  const statusMutation = useUpdateOrderStatus();
  const usersQuery = useUsers(1, 200);
  const customersQuery = useCustomers({ status: "all" });

  const orders = ordersQuery.data?.data ?? [];
  const meta = ordersQuery.data?.meta ?? {};
  const currentPage = Number(meta.page) || page;
  const totalPages = Number(meta.totalPage) || 1;
  const total = Number(meta.total) || 0;

  const agents = useMemo(() => {
    const list = usersQuery.data?.users ?? usersQuery.data?.data ?? usersQuery.data?.items ?? [];
    return list.filter((u) => String(u.role || "").toUpperCase() === "USER");
  }, [usersQuery.data]);

  const customerOptions = useMemo(
    () => [
      { value: "", label: "All customers" },
      ...(customersQuery.data?.data ?? []).map((c) => ({
        value: c.id,
        label: c.owner_name ? `${c.store_name} — ${c.owner_name}` : c.store_name,
      })),
    ],
    [customersQuery.data]
  );

  const hasFilters = Boolean(dateFrom || dateTo || userId || customerId || status);

  // Any filter change goes back to page 1 — the old page may not exist
  // under the new result set.
  const withReset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setDateFrom("");
    setDateTo("");
    setUserId("");
    setCustomerId("");
    setStatus("");
    setPage(1);
  };

  const showToast = (message, variant = "success") => setToast({ open: true, message, variant });

  const confirmAdvance = async () => {
    const { order, next } = pendingAdvance;
    try {
      await statusMutation.mutateAsync({ orderId: order.id, status: next.value });
      showToast(`Order marked ${next.label.toLowerCase()}.`);
    } catch (err) {
      showToast(
        err.response?.data?.error || err.response?.data?.message || "Couldn't update the order status.",
        "error"
      );
    } finally {
      setPendingAdvance(null);
    }
  };

  return (
    <div className="px-4 lg:px-6 py-5 space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-silver-200 tracking-tight">Customer Orders</h2>
        <p className="text-sm text-silver-600 mt-0.5">
          Orders placed by agents at store visits — suggested versus what the customer actually ordered.
        </p>
      </div>

      <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
        {/* Filters */}
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-silver-900/40 flex-wrap">
          <ShoppingCart className="w-4 h-4 text-gold-400" strokeWidth={1.5} />
          <h3 className="text-sm font-medium text-silver-300">All orders</h3>

          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-silver-600" strokeWidth={1.5} />
            <select
              value={userId}
              onChange={(e) => withReset(setUserId)(e.target.value)}
              aria-label="Filter by agent"
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
                "text-silver-300 px-2 py-1 pr-7",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            >
              <option value="">All agents</option>
              {agents.map((a) => (
                <option key={a.id ?? a._id} value={a.id ?? a._id}>
                  {a.name || a.email}
                </option>
              ))}
            </select>
          </div>

          <select
            value={status}
            onChange={(e) => withReset(setStatus)(e.target.value)}
            aria-label="Filter by order status"
            className={clsx(
              "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
              "text-silver-300 px-2 py-1 pr-7",
              "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
              "transition-colors"
            )}
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <div className="w-56">
            <SearchableSelect
              value={customerId}
              onChange={withReset(setCustomerId)}
              options={customerOptions}
              placeholder="All customers"
              emptyText="No customers match"
            />
          </div>

          {!ordersQuery.isLoading && !ordersQuery.isError && (
            <span className="ml-auto text-[11px] text-silver-600">
              {total} total
              {ordersQuery.isFetching && <span className="ml-2 text-gold-400/80">Updating…</span>}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 px-5 py-2.5 border-b border-silver-900/40 flex-wrap">
          <Calendar className="w-3.5 h-3.5 text-silver-600" strokeWidth={1.5} />
          <span className="text-[11px] text-silver-600">Ordered</span>
          <DateInput label="From" value={dateFrom} onChange={withReset(setDateFrom)} max={dateTo || undefined} />
          <span className="text-silver-700 text-xs">–</span>
          <DateInput label="To" value={dateTo} onChange={withReset(setDateTo)} min={dateFrom || undefined} />
          <div className="flex items-center gap-1 ml-1">
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => {
                  const range = getDateRangePreset(preset.key);
                  setDateFrom(range.from);
                  setDateTo(range.to);
                  setPage(1);
                }}
                className="px-2 py-1 rounded-md text-[11px] font-medium text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 ring-1 ring-silver-900/80 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-1.5 py-1 text-[11px] text-silver-500 hover:text-silver-300 rounded transition-colors"
              title="Clear all filters"
            >
              <X className="w-3 h-3" strokeWidth={2} />
              Clear filters
            </button>
          )}
          {rangeInvalid && (
            <span className="text-[11px] text-red-400">“From” must be on or before “To”.</span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
                <th className="px-5 py-2.5 font-semibold w-10" />
                <th className="px-5 py-2.5 font-semibold">Placed</th>
                <th className="px-5 py-2.5 font-semibold">Store</th>
                <th className="px-5 py-2.5 font-semibold">Agent</th>
                <th className="px-5 py-2.5 font-semibold text-right">Products</th>
                <th className="px-5 py-2.5 font-semibold text-right">Total</th>
                <th className="px-5 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {ordersQuery.isLoading ? (
                <SkeletonRows rows={8} />
              ) : ordersQuery.isError ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10">
                    <div className="flex items-start gap-2.5 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {ordersQuery.error?.response?.data?.message ||
                          ordersQuery.error?.message ||
                          "Failed to load orders."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-silver-600">
                    {hasFilters
                      ? "No orders match the current filters."
                      : "No orders yet — they appear here once an agent submits one at a store visit."}
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <OrderRow
                    key={order.id}
                    order={order}
                    expanded={expandedId === order.id}
                    onToggle={() => setExpandedId((cur) => (cur === order.id ? null : order.id))}
                    onAdvance={(next) => setPendingAdvance({ order, next })}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {!ordersQuery.isLoading && !ordersQuery.isError && orders.length > 0 && (
          <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-silver-900/40">
            <div className="text-[11px] text-silver-600">
              Page <span className="text-silver-400">{currentPage}</span> of{" "}
              <span className="text-silver-400">{totalPages}</span>
            </div>
            <div className="flex items-center gap-2">
              <PageButton
                disabled={currentPage <= 1 || ordersQuery.isFetching}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2} />
                Previous
              </PageButton>
              <PageButton
                disabled={currentPage >= totalPages || ordersQuery.isFetching}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" strokeWidth={2} />
              </PageButton>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingAdvance)}
        onClose={() => setPendingAdvance(null)}
        onConfirm={confirmAdvance}
        variant="primary"
        title={`Mark order as ${pendingAdvance?.next.label.toLowerCase() ?? ""}?`}
        message={`${pendingAdvance?.order.storeVisit?.customer?.store_name ?? "This order"} will move forward to “${
          pendingAdvance?.next.label ?? ""
        }”. The status only moves forward and can't be set back.`}
        confirmLabel={`Mark ${pendingAdvance?.next.label.toLowerCase() ?? ""}`}
      />
      <Toast
        open={toast.open}
        message={toast.message}
        variant={toast.variant}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
      />
    </div>
  );
}

/* ── sub-components ─────────────────────────────────── */

function OrderRow({ order, expanded, onToggle, onAdvance }) {
  const next = nextOrderStatus(order.status || "OPEN");
  const customer = order.storeVisit?.customer;
  const agent = order.storeVisit?.user;
  // Lines the agent actually ordered; suggestion-only lines (ordered 0)
  // are still shown in the detail so the admin sees what was declined.
  const orderedCount = (order.items ?? []).filter((i) => i.actual_quantity > 0).length;

  return (
    <Fragment>
      <tr className="border-t border-silver-900/30 hover:bg-brand-900/20 transition-colors">
        <td className="px-5 py-3">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-label={expanded ? "Hide order items" : "Show order items"}
            className="p-1 rounded-md text-silver-500 hover:text-silver-200 hover:bg-silver-900/50 transition-colors"
          >
            <ChevronDown
              className={clsx("w-3.5 h-3.5 transition-transform duration-200", expanded && "rotate-180")}
              strokeWidth={2}
            />
          </button>
        </td>
        <td className="px-5 py-3 text-silver-300 text-[13px] whitespace-nowrap">
          {formatDateTime(order.createdAt)}
        </td>
        <td className="px-5 py-3">
          <p className="text-silver-200 font-medium truncate">{customer?.store_name || "—"}</p>
          <p className="text-[11px] text-silver-600 truncate">
            {customer?.owner_name || "—"}
            {customer?.territory && <span className="ml-2 text-gold-400/80">{customer.territory}</span>}
          </p>
        </td>
        <td className="px-5 py-3 text-silver-400 text-[13px]">{agent?.name || "—"}</td>
        <td className="px-5 py-3 text-right text-silver-400 text-[13px] tabular-nums">{orderedCount}</td>
        <td className="px-5 py-3 text-right text-silver-200 font-medium tabular-nums">
          {formatCurrency(order.total_amount)}
        </td>
        <td className="px-5 py-3 whitespace-nowrap">
          <div className="flex items-center gap-2">
            <OrderStatusBadge status={order.status} />
            {next && (
              <button
                type="button"
                onClick={() => onAdvance(next)}
                className="px-2 py-1 rounded-md text-[11px] font-medium text-gold-400 ring-1 ring-gold-400/30 hover:bg-gold-400/10 transition-colors"
              >
                Mark {next.label.toLowerCase()}
              </button>
            )}
          </div>
        </td>
      </tr>
      {expanded && (
        <tr className="bg-brand-900/20">
          <td colSpan={7} className="px-5 py-3">
            <p className="text-[11px] text-silver-600 mb-1">
              Priced at{" "}
              <span className="text-silver-400">
                {order.price_type === "PRICE_2" ? "Price 2 (wholesale)" : "Price 1 (regular)"}
              </span>
            </p>
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-silver-600">
                  <th className="py-1.5 font-semibold">Product</th>
                  <th className="py-1.5 font-semibold text-right">Suggested</th>
                  <th className="py-1.5 font-semibold text-right">Ordered</th>
                  <th className="py-1.5 font-semibold text-right">Unit price</th>
                  <th className="py-1.5 font-semibold text-right">Line total</th>
                </tr>
              </thead>
              <tbody>
                {(order.items ?? []).map((item) => (
                  <tr key={item.product_id} className="border-t border-silver-900/30">
                    <td className="py-1.5 text-silver-300">{item.product?.product_name || "Unknown product"}</td>
                    <td className="py-1.5 text-right text-silver-500 tabular-nums">{item.suggested_quantity}</td>
                    <td
                      className={clsx(
                        "py-1.5 text-right tabular-nums font-medium",
                        item.actual_quantity > 0 ? "text-silver-200" : "text-silver-600"
                      )}
                    >
                      {item.actual_quantity}
                    </td>
                    <td className="py-1.5 text-right text-silver-500 tabular-nums">
                      {formatCurrency(item.unit_price)}
                    </td>
                    <td className="py-1.5 text-right text-silver-300 tabular-nums">
                      {formatCurrency(Number(item.unit_price) * item.actual_quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </td>
        </tr>
      )}
    </Fragment>
  );
}

function PageButton({ children, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium",
        "border border-silver-900/80 text-silver-300",
        "hover:border-silver-800 hover:text-silver-200 hover:bg-silver-900/40 transition-colors",
        "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-silver-300"
      )}
    >
      {children}
    </button>
  );
}

function SkeletonRows({ rows = 8 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-t border-silver-900/30">
      <td className="px-5 py-3"><div className="h-3 w-3 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-28 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-36 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-24 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-8 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
      <td className="px-5 py-3"><div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
      <td className="px-5 py-3"><div className="h-3 w-20 rounded bg-silver-900/50 animate-pulse" /></td>
    </tr>
  ));
}
