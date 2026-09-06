import { useEffect, useMemo, useState } from "react";
import { Package, Tag, Plus, Trash2, AlertCircle, AlertTriangle, Sparkles } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";
import SearchableSelect from "../SearchableSelect";
import useProducts from "../../hooks/useProducts";
import useStoreInventory from "../../hooks/useStoreInventory";
import useStoreRecommendations from "../../hooks/useStoreRecommendations";
import useCreateTransaction from "../../hooks/useCreateTransaction";

const TYPES = [
  { value: "SALE", label: "Sale" },
  { value: "DELIVERY", label: "Delivery" },
];

// No dedicated "all products" endpoint — pull a wide page once per open,
// same trade-off the admin dashboard makes (fine at today's catalog size).
const WIDE_LIMIT = 1000;

/**
 * Record a SALE or DELIVERY for one store visit.
 *
 * The product source depends on type, because the backend validates
 * stock against different pools:
 *   SALE     — deducts the STORE's stock, so items come from
 *              GET /api/store-inventory/:customer_id (what's actually on
 *              the shelf there right now).
 *   DELIVERY — deducts WAREHOUSE stock, so items come from the regular
 *              product catalog (GET /api/product/).
 *
 * Stock numbers shown here are a courtesy — the backend is authoritative
 * and re-checks at submit time regardless.
 */
export default function RecordTransactionModal({ open, visit, onClose, onSuccess }) {
  const [type, setType] = useState("SALE");
  const [items, setItems] = useState([blankItem()]);
  const [promoCode, setPromoCode] = useState("");
  const [error, setError] = useState("");

  const productsQuery = useProducts({ page: 1, limit: WIDE_LIMIT });
  const storeInventoryQuery = useStoreInventory(visit?.customer_id);
  // Only meaningful (and only fetched) for SALE — a nudge for what tends
  // to sell at this store, not a hard rule.
  const recommendationsQuery = useStoreRecommendations(
    type === "SALE" ? visit?.customer_id : undefined
  );

  const mutation = useCreateTransaction({
    onSuccess: (data) => {
      setError("");
      onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.response?.data?.error;
      setError(msg || "Unable to record the transaction. Please try again.");
    },
  });

  useEffect(() => {
    if (!open) return;
    setType("SALE");
    setItems([blankItem()]);
    setPromoCode("");
    setError("");
    mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, visit?.id]);

  const isLoadingCatalog =
    type === "DELIVERY" ? productsQuery.isLoading : storeInventoryQuery.isLoading;

  const productOptions = useMemo(() => {
    if (type === "DELIVERY") {
      const list = productsQuery.data?.data ?? [];
      return list.map((p) => ({
        value: p.id,
        label: p.product_name,
        sublabel: `${Number(p.stock ?? 0)} in warehouse`,
        stock: Number(p.stock ?? 0),
      }));
    }
    const list = storeInventoryQuery.data?.result ?? [];
    return list.map((p) => ({
      value: p.product_id,
      label: p.product_name,
      sublabel: `${Number(p.quantity ?? 0)} at this store`,
      stock: Number(p.quantity ?? 0),
    }));
  }, [type, productsQuery.data, storeInventoryQuery.data]);

  const selectOptions = useMemo(
    () => productOptions.map((p) => ({ value: p.value, label: `${p.label} — ${p.sublabel}` })),
    [productOptions]
  );

  const updateItem = (id, patch) =>
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const addItem = () => setItems((prev) => [...prev, blankItem()]);
  const removeItem = (id) =>
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));

  const completeItems = items.filter(
    (it) => it.productId && Number(it.quantity) > 0
  );

  const overStockedIds = useMemo(() => {
    const ids = new Set();
    for (const it of completeItems) {
      const opt = productOptions.find((p) => p.value === it.productId);
      if (opt && Number(it.quantity) > opt.stock) ids.add(it.id);
    }
    return ids;
  }, [completeItems, productOptions]);

  const canSubmit =
    Boolean(visit) &&
    completeItems.length > 0 &&
    overStockedIds.size === 0 &&
    !mutation.isPending;

  const recommendations = recommendationsQuery.data?.result ?? [];

  // Drop a recommended product into the first empty row, or append one —
  // whichever avoids clobbering something the agent already picked.
  const addRecommended = (productId) => {
    setItems((prev) => {
      const emptyIdx = prev.findIndex((it) => !it.productId);
      if (emptyIdx !== -1) {
        const next = [...prev];
        next[emptyIdx] = { ...next[emptyIdx], productId };
        return next;
      }
      if (prev.some((it) => it.productId === productId)) return prev;
      return [...prev, { ...blankItem(), productId }];
    });
  };

  const handleTypeChange = (next) => {
    setType(next);
    // Line items reference product ids from the OLD source (store vs.
    // warehouse) — they won't mean anything under the new source.
    setItems([blankItem()]);
    if (next !== "SALE") setPromoCode("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError("");
    mutation.mutate({
      storeVisitId: visit.id,
      type,
      items: completeItems.map((it) => ({
        product_id: it.productId,
        quantity: Number(it.quantity),
      })),
      promoCode: type === "SALE" ? promoCode.trim().toUpperCase() : undefined,
    });
  };

  return (
    <Modal
      open={open}
      onClose={mutation.isPending ? undefined : onClose}
      title="Record sale or delivery"
      description={visit ? `${visit.store_name} — ${visit.owner_name || "—"}` : undefined}
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        {/* Type — segmented */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Type
          </label>
          <div
            role="radiogroup"
            className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-silver-900/80 bg-brand-900/60"
          >
            {TYPES.map((t) => {
              const selected = type === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleTypeChange(t.value)}
                  disabled={mutation.isPending}
                  className={clsx(
                    "inline-flex items-center justify-center px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-150",
                    selected
                      ? "bg-gold-400 text-on-gold shadow-sm"
                      : "text-silver-400 hover:text-silver-200 hover:bg-silver-900/40",
                    "disabled:opacity-60 disabled:cursor-not-allowed"
                  )}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-silver-700 mt-1">
            {type === "SALE"
              ? "Deducts stock from this store."
              : "Deducts warehouse stock and adds it to this store."}
          </p>
        </div>

        {/* Recommended — SALE only, and only when there's something to show */}
        {type === "SALE" && recommendations.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 mb-1.5 text-[11px] text-silver-500">
              <Sparkles className="w-3 h-3 text-gold-400" strokeWidth={2} />
              Top sellers at this store
            </div>
            <div className="flex flex-wrap gap-1.5">
              {recommendations.map((r) => (
                <button
                  key={r.product_id}
                  type="button"
                  onClick={() => addRecommended(r.product_id)}
                  disabled={mutation.isPending}
                  className={clsx(
                    "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium",
                    "bg-gold-400/10 text-gold-400 hover:bg-gold-400/20 transition-colors",
                    "disabled:opacity-40 disabled:cursor-not-allowed"
                  )}
                >
                  <Plus className="w-3 h-3" strokeWidth={2.5} />
                  {r.product_name}
                  <span className="text-silver-600 font-normal">({r.total_sold} sold)</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Items */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-medium text-silver-300">Items</label>
            <button
              type="button"
              onClick={addItem}
              disabled={mutation.isPending}
              className={clsx(
                "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold",
                "text-gold-400 hover:text-gold-300 hover:bg-gold-400/10 transition-colors",
                "disabled:opacity-40 disabled:cursor-not-allowed"
              )}
            >
              <Plus className="w-3 h-3" strokeWidth={2.5} />
              Add item
            </button>
          </div>

          {isLoadingCatalog ? (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <div key={i} className="h-11 rounded-lg bg-silver-900/40 animate-pulse" />
              ))}
            </div>
          ) : productOptions.length === 0 ? (
            <p className="text-sm text-silver-600 py-3">
              {type === "SALE"
                ? "This store has no stock on hand yet — record a delivery first."
                : "No products available."}
            </p>
          ) : (
            <div className="space-y-2">
              {items.map((it) => {
                const isOver = overStockedIds.has(it.id);
                return (
                  <div
                    key={it.id}
                    className={clsx(
                      "rounded-lg border p-2.5",
                      isOver ? "border-red-500/40 bg-red-500/[0.04]" : "border-silver-900/60 bg-brand-900/30"
                    )}
                  >
                    <div className="flex items-start gap-2">
                      <div className="flex-1 min-w-0">
                        <SearchableSelect
                          value={it.productId}
                          onChange={(val) => updateItem(it.id, { productId: val })}
                          options={selectOptions}
                          placeholder="Select product"
                          disabled={mutation.isPending}
                          leadingIcon={Package}
                          emptyText="No products match"
                        />
                      </div>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        step="1"
                        value={it.quantity}
                        onChange={(e) => updateItem(it.id, { quantity: e.target.value })}
                        placeholder="Qty"
                        disabled={mutation.isPending}
                        className={clsx(
                          "w-20 rounded-lg border bg-brand-900/60 px-2.5 py-2.5 text-sm text-silver-200 text-center",
                          "border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
                          "transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(it.id)}
                        disabled={mutation.isPending || items.length === 1}
                        title={items.length === 1 ? "At least one item" : "Remove"}
                        className={clsx(
                          "shrink-0 p-2.5 rounded-md transition-colors",
                          "text-silver-600 hover:text-red-400 hover:bg-red-500/10",
                          "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-silver-600"
                        )}
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                    {isOver && (
                      <div className="mt-2 flex items-start gap-1.5 text-[11px] text-red-400">
                        <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" strokeWidth={2} />
                        <span>Not enough stock for this quantity.</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Promo code — SALE only */}
        {type === "SALE" && (
          <div>
            <label className="block text-sm font-medium text-silver-300 mb-1.5">
              Promo code <span className="text-silver-700 font-normal">(optional)</span>
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                <Tag className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
              </div>
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="e.g. WELCOME10"
                disabled={mutation.isPending}
                className={clsx(
                  "block w-full rounded-lg border bg-brand-900/60 pl-10 pr-4 py-2.5 uppercase tracking-wider font-mono",
                  "text-sm text-silver-200 placeholder:text-silver-700 placeholder:normal-case placeholder:tracking-normal placeholder:font-sans",
                  "border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
                  "transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
                )}
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 -mx-5 -mb-5 px-5 py-4 mt-5 border-t border-silver-900/60 bg-brand-900/30 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            disabled={mutation.isPending}
            className="px-4 py-2 rounded-lg text-sm font-medium text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className={clsx(
              "px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150",
              "bg-gold-400 text-on-gold hover:bg-gold-300 active:scale-[0.98]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-800",
              "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            )}
          >
            {mutation.isPending ? (
              <span className="inline-flex items-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Recording...
              </span>
            ) : (
              "Record transaction"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}

let _rowSeq = 0;
function blankItem() {
  _rowSeq += 1;
  return { id: `item-${_rowSeq}`, productId: "", quantity: "1" };
}
