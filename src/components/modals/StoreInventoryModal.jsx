import { AlertCircle, Package, PackageX, PackageSearch } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";
import useStoreInventory from "../../hooks/useStoreInventory";

// No backend threshold exists for store-level stock yet (unlike warehouse
// Inventory's reorder_level) — this is a fixed UI-only heuristic, not a
// configured business rule. Revisit once the backend adds a real
// per-store reorder level.
const LOW_STOCK_THRESHOLD = 5;

/**
 * Read-only "how much do I have at this store right now" screen for
 * agents (B9) — previously only visible buried inside the sale/adjust
 * modals' product picker. Also flags low/out-of-stock products (B10)
 * using a client-side threshold since the backend has no stored one.
 */
export default function StoreInventoryModal({ open, visit, onClose }) {
  const query = useStoreInventory(open ? visit?.customer_id : undefined);
  const items = [...(query.data?.result ?? [])].sort((a, b) => a.quantity - b.quantity);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Store inventory"
      description={visit ? `Current stock at ${visit.store_name}` : undefined}
    >
      <div className="p-5">
        {query.isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-lg bg-silver-900/40 animate-pulse" />
            ))}
          </div>
        ) : query.isError ? (
          <div className="flex items-start gap-2.5 text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>
              {query.error?.response?.data?.message || "Failed to load store inventory."}
            </span>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-6">
            <PackageSearch className="w-6 h-6 text-silver-700 mx-auto mb-2" strokeWidth={1.25} />
            <p className="text-sm text-silver-600">No stock has been recorded at this store yet.</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {items.map((item) => (
              <div
                key={item.product_id}
                className="flex items-center gap-3 rounded-lg border border-silver-900/60 bg-brand-900/30 px-3.5 py-2.5"
              >
                <div className="w-8 h-8 rounded-md bg-brand-700 ring-1 ring-silver-800 flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4 text-silver-500" strokeWidth={1.75} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-silver-200 font-medium truncate">
                    {item.product_name || "Unknown product"}
                  </p>
                  <p className="text-[11px] text-silver-600 tabular-nums">{item.quantity} on hand</p>
                </div>
                <StockBadge quantity={item.quantity} />
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-end pt-2 -mx-5 -mb-5 px-5 py-4 mt-5 border-t border-silver-900/60 bg-brand-900/30 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}

function StockBadge({ quantity }) {
  if (quantity <= 0) {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-red-500/10 text-red-400 shrink-0">
        <PackageX className="w-3 h-3" strokeWidth={2} />
        Out of stock
      </span>
    );
  }
  if (quantity <= LOW_STOCK_THRESHOLD) {
    return (
      <span
        className={clsx(
          "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide shrink-0",
          "bg-amber-500/10 text-amber-400"
        )}
      >
        Low stock
      </span>
    );
  }
  return null;
}
