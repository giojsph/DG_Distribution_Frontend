import { useEffect, useMemo, useState } from "react";
import { Package, AlertCircle } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";
import SearchableSelect from "../SearchableSelect";
import useStoreInventory from "../../hooks/useStoreInventory";
import useAdjustStoreStock from "../../hooks/useAdjustStoreStock";

const TYPES = [
  { value: "IN", label: "Stock in" },
  { value: "OUT", label: "Stock out" },
];

/**
 * Direct store-stock correction outside a formal transaction — breakage,
 * spoilage, a recount, a return not tied to a sale. Deliberately separate
 * from RecordTransactionModal: this doesn't create a Transaction record
 * or touch warehouse stock, just the store's own inventory number.
 */
export default function AdjustStockModal({ open, visit, onClose, onSuccess }) {
  const [productId, setProductId] = useState("");
  const [type, setType] = useState("IN");
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState("");

  const storeInventoryQuery = useStoreInventory(visit?.customer_id);
  const mutation = useAdjustStoreStock({
    onSuccess: (data) => {
      setError("");
      onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.response?.data?.error;
      setError(msg || "Unable to adjust stock. Please try again.");
    },
  });

  useEffect(() => {
    if (!open) return;
    setProductId("");
    setType("IN");
    setQuantity("1");
    setError("");
    mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, visit?.id]);

  const options = useMemo(() => {
    const list = storeInventoryQuery.data?.result ?? [];
    return list.map((p) => ({
      value: p.product_id,
      label: `${p.product_name} — ${Number(p.quantity ?? 0)} on hand`,
    }));
  }, [storeInventoryQuery.data]);

  const qtyNum = Number(quantity);
  const canSubmit =
    Boolean(visit) &&
    Boolean(productId) &&
    Number.isInteger(qtyNum) &&
    qtyNum > 0 &&
    !mutation.isPending;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError("");
    mutation.mutate({
      customerId: visit.customer_id,
      productId,
      quantity: qtyNum,
      type,
      storeVisitId: visit.id,
    });
  };

  return (
    <Modal
      open={open}
      onClose={mutation.isPending ? undefined : onClose}
      title="Adjust store stock"
      description={
        visit
          ? `${visit.store_name} — correct stock outside a sale (breakage, recount, etc.)`
          : undefined
      }
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Adjustment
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
                  onClick={() => setType(t.value)}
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
        </div>

        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">Product</label>
          <SearchableSelect
            value={productId}
            onChange={setProductId}
            options={options}
            placeholder={
              storeInventoryQuery.isLoading
                ? "Loading stock..."
                : options.length === 0
                ? "No stock recorded at this store"
                : "Select product"
            }
            disabled={mutation.isPending || storeInventoryQuery.isLoading}
            leadingIcon={Package}
            emptyText="No products match"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">Quantity</label>
          <input
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            disabled={mutation.isPending}
            className={clsx(
              "block w-full rounded-lg border bg-brand-900/60 px-3.5 py-2.5",
              "text-sm text-silver-200",
              "border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
              "transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
            )}
          />
        </div>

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
            {mutation.isPending ? "Saving..." : "Save adjustment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
