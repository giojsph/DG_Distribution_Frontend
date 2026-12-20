import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Package,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";
import ConfirmDialog from "../ConfirmDialog";
import OrderStatusBadge from "../OrderStatusBadge";
import SearchableSelect from "../SearchableSelect";
import useProducts from "../../hooks/useProducts";
import useStoreInventory from "../../hooks/useStoreInventory";
import useVisitCount from "../../hooks/useVisitCount";
import useOrderByVisit from "../../hooks/useOrderByVisit";
import useSubmitVisitCount from "../../hooks/useSubmitVisitCount";
import useSubmitOrder from "../../hooks/useSubmitOrder";
import { formatCurrency, formatDateTime } from "../../utils/format";

// No "all products" endpoint — pull a wide page once per open, same
// trade-off the admin dashboard makes.
const WIDE_LIMIT = 1000;

/**
 * The agent's per-visit ordering flow, in three stages:
 *
 *   1. Count   — the agent counts what's physically on the store's shelves.
 *                Products left blank count as 0.
 *   2. Order   — the server turns that count into suggested quantities
 *                (last-30-day demand minus what's on the shelf). The agent
 *                sets the FINAL quantity the customer actually orders next
 *                to each suggestion, and can add products that weren't
 *                suggested.
 *   3. View    — once submitted the order is final (the backend rejects
 *                changes and further counts); the modal shows it read-only.
 *
 * The stage is derived from server state, so reopening the modal always
 * lands on the right one: an existing order -> view, an existing count ->
 * order, otherwise count. "Recount" is available until the order is final.
 */
export default function StoreOrderModal({ open, visit, onClose, onSuccess }) {
  const visitId = open ? visit?.id : undefined;
  const customerId = open ? visit?.customer_id : undefined;

  const orderQuery = useOrderByVisit(visitId);
  const countQuery = useVisitCount({ customerId, storeVisitId: visitId });
  const productsQuery = useProducts({ page: 1, limit: WIDE_LIMIT });
  const storeInventoryQuery = useStoreInventory(customerId);

  const [counts, setCounts] = useState({}); // productId -> input string
  const [finals, setFinals] = useState({}); // productId -> input string (overrides the suggestion)
  const [extraIds, setExtraIds] = useState([]); // products added beyond the suggestions
  const [priceType, setPriceType] = useState("PRICE_1"); // PRICE_1 regular | PRICE_2 wholesale
  const [recounting, setRecounting] = useState(false);
  const [search, setSearch] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");

  const countMutation = useSubmitVisitCount({
    onSuccess: () => {
      setError("");
      setRecounting(false);
      // The suggestions just changed — drop any quantities typed against
      // the previous ones.
      setFinals({});
      setExtraIds([]);
    },
    onError: (err) => setError(errorMessage(err, "Unable to save the store count. Please try again.")),
  });
  const orderMutation = useSubmitOrder({
    onError: (err) => setError(errorMessage(err, "Unable to submit the order. Please try again.")),
  });

  useEffect(() => {
    if (!open) return;
    setCounts({});
    setFinals({});
    setExtraIds([]);
    setPriceType("PRICE_1");
    setRecounting(false);
    setSearch("");
    setConfirmOpen(false);
    setError("");
    countMutation.reset();
    orderMutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, visit?.id]);

  const order = orderQuery.data ?? null;
  const countRows = useMemo(() => countQuery.data?.result ?? [], [countQuery.data]);
  const hasCount = countRows.length > 0;
  const stage = order ? "view" : hasCount && !recounting ? "order" : "count";

  const products = useMemo(() => productsQuery.data?.data ?? [], [productsQuery.data]);
  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const systemQtyById = useMemo(() => {
    const map = new Map();
    for (const row of storeInventoryQuery.data?.result ?? []) map.set(row.product_id, row.quantity);
    return map;
  }, [storeInventoryQuery.data]);

  const isLoading = orderQuery.isLoading || countQuery.isLoading || storeInventoryQuery.isLoading;
  const loadError = orderQuery.error || countQuery.error || storeInventoryQuery.error;
  const busy = countMutation.isPending || orderMutation.isPending;

  /* ── stage 1: count ─────────────────────────────────── */

  // Untouched inputs follow current stock; explicit edits (including blanks) stay intact.
  const countValue = (id) => counts[id] ?? String(systemQtyById.get(id) ?? "");

  const startRecount = () => {
    // Pre-fill with the last submitted count so a recount is an edit, not
    // a fresh start.
    const seeded = {};
    for (const row of countRows) seeded[row.product_id] = String(row.quantity);
    setCounts(seeded);
    setError("");
    setRecounting(true);
  };

  const visibleProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.product_name?.toLowerCase().includes(q) ||
        p.model_name?.toLowerCase().includes(q)
    );
  }, [products, search]);

  const invalidCountIds = useMemo(() => {
    const ids = new Set();
    for (const product of products) {
      const value = counts[product.id] ?? String(systemQtyById.get(product.id) ?? "");
      const maximum = systemQtyById.get(product.id);
      if (!isQuantity(value) || toQuantity(value) > 2147483647 ||
          (maximum != null && toQuantity(value) > maximum)) ids.add(product.id);
    }
    return ids;
  }, [counts, products, systemQtyById]);
  const countedCount = products.filter((p) => countValue(p.id).trim() !== "").length;

  const canSubmitCount =
    products.length > 0 && invalidCountIds.size === 0 && !busy &&
    !storeInventoryQuery.isFetching && !storeInventoryQuery.isError;

  const handleSubmitCount = (e) => {
    e.preventDefault();
    if (!canSubmitCount) return;
    setError("");
    countMutation.mutate({
      customerId: visit.customer_id,
      storeVisitId: visit.id,
      items: products.map((p) => ({
        product_id: p.id,
        quantity: toQuantity(countValue(p.id)),
      })),
    });
  };

  /* ── stage 2: order ─────────────────────────────────── */

  // Show up to five best sellers even when the shelf already covers demand.
  // Pricing changes the order's unit prices, so both price options share this ranking.
  const suggestedRows = useMemo(
    () =>
      countRows
        .filter((row) => row.active && unitsSold(row) > 0)
        .sort(
          (a, b) =>
            unitsSold(b) - unitsSold(a) ||
            b.suggested_quantity - a.suggested_quantity ||
            String(a.product_name).localeCompare(String(b.product_name))
        )
        .slice(0, 5),
    [countRows]
  );
  const suggestedIds = useMemo(() => new Set(suggestedRows.map((r) => r.product_id)), [suggestedRows]);

  const finalValue = (id, fallback) => finals[id] ?? String(fallback);

  const orderLines = useMemo(() => {
    const lines = [];
    for (const row of suggestedRows) {
      lines.push({ productId: row.product_id, value: finals[row.product_id] ?? String(row.suggested_quantity) });
    }
    for (const id of extraIds) lines.push({ productId: id, value: finals[id] ?? "" });
    return lines;
  }, [suggestedRows, extraIds, finals]);

  const hasInvalidLine = orderLines.some((l) => !isQuantity(l.value));
  const positiveLines = orderLines.filter((l) => isQuantity(l.value) && toQuantity(l.value) > 0);
  // Price 1 is the regular price, Price 2 the wholesale price (not every product has one).
  const unitPrice = (id) => {
    const product = productById.get(id);
    return Number((priceType === "PRICE_2" ? product?.wholesale_price : product?.price) ?? 0);
  };
  const missingPrice2 =
    priceType === "PRICE_2"
      ? positiveLines
          .filter((l) => !productById.get(l.productId)?.wholesale_price)
          .map((l) => productById.get(l.productId)?.product_name || "Unknown product")
      : [];
  const estimatedTotal = positiveLines.reduce((sum, l) => sum + toQuantity(l.value) * unitPrice(l.productId), 0);
  const canSubmitOrder = positiveLines.length > 0 && !hasInvalidLine && missingPrice2.length === 0 && !busy;

  const addableOptions = useMemo(
    () =>
      products
        .filter((p) => !suggestedIds.has(p.id) && !extraIds.includes(p.id))
        .map((p) => ({ value: p.id, label: p.product_name })),
    [products, suggestedIds, extraIds]
  );

  const addExtra = (id) => {
    if (!id) return;
    setExtraIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setFinals((prev) => ({ ...prev, [id]: prev[id] ?? "1" }));
  };
  const removeExtra = (id) => {
    setExtraIds((prev) => prev.filter((x) => x !== id));
    setFinals((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleConfirmOrder = async () => {
    setError("");
    try {
      const res = await orderMutation.mutateAsync({
        storeVisitId: visit.id,
        priceType,
        items: positiveLines.map((l) => ({
          product_id: l.productId,
          quantity: toQuantity(l.value),
        })),
      });
      setConfirmOpen(false);
      onSuccess?.(res);
    } catch {
      // Surfaced via the mutation's onError; close the confirm so the
      // message is visible and the agent can adjust.
      setConfirmOpen(false);
    }
  };

  /* ── render ─────────────────────────────────────────── */

  const title =
    stage === "view" ? "Customer order" : stage === "order" ? "Place order" : "Count store inventory";
  const description = visit
    ? stage === "count"
      ? `${visit.store_name} — count what's on the shelves right now`
      : `${visit.store_name} — ${visit.owner_name || "—"}`
    : undefined;

  return (
    <>
      <Modal
        open={open}
        onClose={busy ? undefined : onClose}
        title={title}
        description={description}
        maxWidth="max-w-[560px]"
      >
        <div className="p-5 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-silver-900/40 animate-pulse" />
              ))}
            </div>
          ) : loadError ? (
            <div className="flex items-start gap-2.5 text-sm text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
              <span>{errorMessage(loadError, "Failed to load this visit's order details.")}</span>
            </div>
          ) : stage === "view" ? (
            <OrderView order={order} onClose={onClose} />
          ) : stage === "count" ? (
            <form onSubmit={handleSubmitCount} className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products…"
                  className={clsx(fieldCls, "pl-9")}
                />
              </div>

              {productsQuery.isLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-12 rounded-lg bg-silver-900/40 animate-pulse" />
                  ))}
                </div>
              ) : products.length === 0 ? (
                <p className="text-sm text-silver-600 py-3">No products available.</p>
              ) : visibleProducts.length === 0 ? (
                <p className="text-sm text-silver-600 py-3">No products match “{search}”.</p>
              ) : (
                <div className="space-y-2 max-h-[46vh] overflow-y-auto pr-1">
                  {visibleProducts.map((p) => {
                    const invalid = invalidCountIds.has(p.id);
                    const system = systemQtyById.get(p.id);
                    return (
                      <div
                        key={p.id}
                        className={clsx(
                          "flex items-center gap-3 rounded-lg border px-3 py-2",
                          invalid
                            ? "border-red-500/40 bg-red-500/[0.04]"
                            : "border-silver-900/60 bg-brand-900/30"
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-silver-200 font-medium truncate">{p.product_name}</p>
                          <p className="text-[11px] text-silver-600 truncate">
                            {p.model_name || "—"}
                            {system != null && <span className="ml-2">System: {system}</span>}
                          </p>
                          {invalid && (
                            <p id={`count-error-${p.id}`} className="text-[11px] text-red-400 mt-1" role="alert">
                              {system != null && toQuantity(countValue(p.id)) > system
                                ? `Count cannot exceed ${system}. Record a delivery or stock correction first.`
                                : "Enter a whole number from 0 to 2,147,483,647."}
                            </p>
                          )}
                        </div>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          max={system ?? 2147483647}
                          step="1"
                          value={countValue(p.id)}
                          onChange={(e) => setCounts((prev) => ({ ...prev, [p.id]: e.target.value }))}
                          placeholder="0"
                          aria-label={`Count for ${p.product_name}`}
                          aria-invalid={invalid}
                          aria-describedby={invalid ? `count-error-${p.id}` : undefined}
                          disabled={busy}
                          className={qtyCls}
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="text-[11px] text-silver-600">
                {countedCount} of {products.length} products entered. Recorded stock is prefilled;
                adjust it to the shelf count. Anything left blank is counted as 0.
              </p>

              <Footer>
                {recounting && (
                  <button
                    type="button"
                    onClick={() => setRecounting(false)}
                    disabled={busy}
                    className={ghostBtnCls}
                  >
                    Back to order
                  </button>
                )}
                <button type="button" onClick={onClose} disabled={busy} className={ghostBtnCls}>
                  Cancel
                </button>
                <button type="submit" disabled={!canSubmitCount} className={primaryBtnCls}>
                  {countMutation.isPending ? "Saving..." : "Save count & see suggestions"}
                </button>
              </Footer>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 text-[11px] text-silver-500">
                <Sparkles className="w-3 h-3 text-gold-400" strokeWidth={2} />
                Top 5 sellers at this store (1 = most units sold), using sales from the last 30 days
                or since the previous count, whichever is higher. Items appear even when current stock
                covers demand. Set the final quantity the customer is ordering.
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] uppercase tracking-wider text-silver-600">Price</span>
                <div className="inline-flex rounded-lg bg-brand-900/60 p-0.5 ring-1 ring-silver-900/80">
                  {[
                    { value: "PRICE_1", label: "Price 1 · Regular" },
                    { value: "PRICE_2", label: "Price 2 · Wholesale" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPriceType(opt.value)}
                      disabled={busy}
                      aria-pressed={priceType === opt.value}
                      className={clsx(
                        "px-3 py-1.5 rounded-md text-xs font-medium transition-colors disabled:opacity-60",
                        priceType === opt.value
                          ? "bg-gold-400 text-on-gold"
                          : "text-silver-400 hover:text-silver-200"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              {missingPrice2.length > 0 && (
                <p className="text-[11px] text-amber-400 -mt-1.5">
                  No Price 2 set for {missingPrice2.join(", ")} — remove it from the order or use Price 1.
                </p>
              )}

              {suggestedRows.length === 0 && extraIds.length === 0 && (
                <div className="rounded-lg border border-silver-900/60 bg-brand-900/30 px-3.5 py-4 text-center">
                  <ClipboardCheck className="w-6 h-6 text-silver-700 mx-auto mb-1.5" strokeWidth={1.25} />
                  <p className="text-sm text-silver-500">
                    No sales recorded for this store in the recent sales period.
                  </p>
                  <p className="text-[11px] text-silver-700 mt-0.5">
                    You can still add any product the customer wants below.
                  </p>
                </div>
              )}

              <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-1">
                {suggestedRows.map((row, index) => {
                  const value = finalValue(row.product_id, row.suggested_quantity);
                  const invalid = !isQuantity(value);
                  return (
                    <div
                      key={row.product_id}
                      className={clsx(
                        "flex items-center gap-3 rounded-lg border px-3 py-2.5",
                        invalid
                          ? "border-red-500/40 bg-red-500/[0.04]"
                          : "border-silver-900/60 bg-brand-900/30"
                      )}
                    >
                      <span
                        className={clsx(
                          "shrink-0 w-6 h-6 rounded-full grid place-items-center text-[11px] font-semibold tabular-nums",
                          index === 0 ? "bg-gold-400 text-on-gold" : "bg-silver-900/60 text-silver-400"
                        )}
                        title={index === 0 ? "Best seller at this store" : `Rank ${index + 1} by recent sales`}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-silver-200 font-medium truncate">{row.product_name}</p>
                        <p className="text-[11px] text-silver-600 tabular-nums">
                          {row.previous_quantity != null
                            ? `Counted ${row.quantity} · sold ${row.units_depleted} since last count · ${row.recent_units_out} (30d)`
                            : `Counted ${row.quantity} · sold ${row.recent_units_out} (30d)`}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[10px] uppercase tracking-wider text-silver-600">Suggested</p>
                        <p className="text-sm font-semibold text-gold-400 tabular-nums">
                          {row.suggested_quantity}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <p className="text-[10px] uppercase tracking-wider text-silver-600 text-center mb-0.5">
                          Final
                        </p>
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          step="1"
                          value={value}
                          onChange={(e) => setFinals((prev) => ({ ...prev, [row.product_id]: e.target.value }))}
                          aria-label={`Final order quantity for ${row.product_name}`}
                          disabled={busy}
                          className={qtyCls}
                        />
                      </div>
                    </div>
                  );
                })}

                {extraIds.map((id) => {
                  const product = productById.get(id);
                  const value = finalValue(id, "");
                  const invalid = !isQuantity(value);
                  return (
                    <div
                      key={id}
                      className={clsx(
                        "flex items-center gap-3 rounded-lg border px-3 py-2.5",
                        invalid
                          ? "border-red-500/40 bg-red-500/[0.04]"
                          : "border-silver-900/60 bg-brand-900/30"
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-silver-200 font-medium truncate">
                          {product?.product_name || "Unknown product"}
                        </p>
                        <p className="text-[11px] text-silver-600">Added by you — not suggested</p>
                      </div>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        step="1"
                        value={value}
                        onChange={(e) => setFinals((prev) => ({ ...prev, [id]: e.target.value }))}
                        aria-label={`Final order quantity for ${product?.product_name}`}
                        disabled={busy}
                        className={qtyCls}
                      />
                      <button
                        type="button"
                        onClick={() => removeExtra(id)}
                        disabled={busy}
                        title="Remove"
                        className="shrink-0 p-2 rounded-md transition-colors text-silver-600 hover:text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div>
                <p className="text-[11px] text-silver-600 mb-1.5 inline-flex items-center gap-1">
                  <Plus className="w-3 h-3" strokeWidth={2.5} />
                  Add another product
                </p>
                <SearchableSelect
                  value=""
                  onChange={addExtra}
                  options={addableOptions}
                  placeholder="Select a product to add"
                  disabled={busy || addableOptions.length === 0}
                  leadingIcon={Package}
                  emptyText="No products match"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg bg-brand-900/40 px-3.5 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-silver-600">Estimated total</span>
                <span className="text-sm font-semibold text-silver-200 tabular-nums">
                  {formatCurrency(estimatedTotal)}
                </span>
              </div>

              <Footer>
                <button type="button" onClick={startRecount} disabled={busy} className={ghostBtnCls}>
                  Recount
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  disabled={!canSubmitOrder}
                  className={primaryBtnCls}
                >
                  Submit final order
                </button>
              </Footer>
              {positiveLines.length === 0 && !hasInvalidLine && (
                <p className="text-[11px] text-silver-600 -mt-2 text-right">
                  Enter a quantity above zero for at least one product.
                </p>
              )}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmOrder}
        title="Submit final order?"
        message={`${positiveLines.length} product${positiveLines.length === 1 ? "" : "s"}, about ${formatCurrency(
          estimatedTotal
        )}. Once submitted the order is final — it can't be changed and the store count is locked.`}
        confirmLabel="Submit order"
        variant="primary"
      />
    </>
  );
}

/* ── read-only view ─────────────────────────────────── */

function OrderView({ order, onClose }) {
  const lines = (order.items ?? []).filter(
    (item) => item.actual_quantity > 0 || item.suggested_quantity > 0
  );
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-emerald-400">
        <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
        Final order submitted {formatDateTime(order.createdAt)}
      </div>
      <div className="flex items-center gap-2 text-[11px] text-silver-600">
        Status <OrderStatusBadge status={order.status} />
        <span className="ml-1">
          Priced at{" "}
          <span className="text-silver-400">
            {order.price_type === "PRICE_2" ? "Price 2 (wholesale)" : "Price 1 (regular)"}
          </span>
        </span>
      </div>
      {order.status !== "DELIVERED" && (
        <p className="text-[11px] text-silver-600 -mt-2">Counts toward your sales once it is delivered.</p>
      )}

      <div className="space-y-2 max-h-[46vh] overflow-y-auto pr-1">
        {lines.map((item) => (
          <div
            key={item.product_id}
            className="flex items-center gap-3 rounded-lg border border-silver-900/60 bg-brand-900/30 px-3 py-2.5"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm text-silver-200 font-medium truncate">
                {item.product?.product_name || "Unknown product"}
              </p>
              <p className="text-[11px] text-silver-600 tabular-nums">
                Suggested {item.suggested_quantity} · {formatCurrency(item.unit_price)} each
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] uppercase tracking-wider text-silver-600">Ordered</p>
              <p
                className={clsx(
                  "text-sm font-semibold tabular-nums",
                  item.actual_quantity > 0 ? "text-silver-200" : "text-silver-600"
                )}
              >
                {item.actual_quantity}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between rounded-lg bg-brand-900/40 px-3.5 py-2.5">
        <span className="text-[11px] uppercase tracking-wider text-silver-600">Order total</span>
        <span className="text-sm font-semibold text-silver-200 tabular-nums">
          {formatCurrency(order.total_amount)}
        </span>
      </div>

      <Footer>
        <button type="button" onClick={onClose} className={ghostBtnCls}>
          Close
        </button>
      </Footer>
    </div>
  );
}

/* ── helpers ────────────────────────────────────────── */

function Footer({ children }) {
  return (
    <div className="flex items-center justify-end gap-2 pt-2 -mx-5 -mb-5 px-5 py-4 mt-5 border-t border-silver-900/60 bg-brand-900/30 rounded-b-xl">
      {children}
    </div>
  );
}

// Keep sellers visible when a repeat count has no new depletion but recent sales exist.
function unitsSold(row) {
  return Math.max(row.units_depleted ?? 0, row.recent_units_out ?? 0);
}

// Blank means 0 (an empty count / no order); anything else must be a whole
// number — mirrors the backend's non-negative-integer check.
function isQuantity(value) {
  const text = String(value ?? "").trim();
  return text === "" || /^\d+$/.test(text);
}

function toQuantity(value) {
  const text = String(value ?? "").trim();
  return text === "" ? 0 : Number(text);
}

function errorMessage(err, fallback) {
  return err?.response?.data?.message || err?.response?.data?.error || fallback;
}

const fieldCls = clsx(
  "block w-full rounded-lg border bg-brand-900/60 pr-3 py-2.5",
  "text-sm text-silver-200 placeholder:text-silver-700",
  "border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
  "transition-colors duration-150"
);

const qtyCls = clsx(
  "w-20 rounded-lg border bg-brand-900/60 px-2.5 py-2.5 text-sm text-silver-200 text-center",
  "border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
  "transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
);

const ghostBtnCls =
  "px-4 py-2 rounded-lg text-sm font-medium text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 transition-colors disabled:opacity-50";

const primaryBtnCls = clsx(
  "px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150",
  "bg-gold-400 text-on-gold hover:bg-gold-300 active:scale-[0.98]",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-800",
  "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
);
