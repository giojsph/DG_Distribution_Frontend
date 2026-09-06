import { AlertCircle, Sparkles, TrendingUp } from "lucide-react";
import Modal from "../Modal";
import useStoreRecommendations from "../../hooks/useStoreRecommendations";

/**
 * Top-selling products at one store this month, computed server-side from
 * StockMovement OUT records. Read-only — this is the same recommendation
 * data agents see inline in the Sale flow, surfaced here for admins who
 * want to check a store without going through a transaction.
 */
export default function StoreRecommendationsModal({ open, customer, onClose }) {
  const query = useStoreRecommendations(open ? customer?.id : undefined);
  const recommendations = query.data?.result ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Product recommendations"
      description={customer ? `Top sellers at ${customer.store_name} this month` : undefined}
    >
      <div className="p-5">
        {query.isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-silver-900/40 animate-pulse" />
            ))}
          </div>
        ) : query.isError ? (
          <div className="flex items-start gap-2.5 text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>
              {query.error?.response?.data?.message || "Failed to load recommendations."}
            </span>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="text-center py-6">
            <Sparkles className="w-6 h-6 text-silver-700 mx-auto mb-2" strokeWidth={1.25} />
            <p className="text-sm text-silver-600">
              No sales recorded at this store yet this month — nothing to recommend from.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {recommendations.map((r, i) => (
              <div
                key={r.product_id}
                className="flex items-center gap-3 rounded-lg border border-silver-900/60 bg-brand-900/30 px-3.5 py-2.5"
              >
                <div className="w-6 h-6 rounded-full bg-gold-400/10 text-gold-400 flex items-center justify-center text-[11px] font-bold shrink-0">
                  {i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-silver-200 font-medium truncate">
                    {r.product_name || "Unknown product"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 shrink-0">
                  <TrendingUp className="w-3 h-3" strokeWidth={2} />
                  {r.total_sold} sold
                </div>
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
