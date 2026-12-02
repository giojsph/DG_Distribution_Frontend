import { useEffect, useState } from "react";
import {
  PackagePlus,
  PackageMinus,
  AlertTriangle,
  Hash,
} from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";

/**
 * Stock IN / OUT adjustment modal. One component handles both directions
 * — the visual treatment changes (emerald for IN, amber for OUT) so the
 * user is never in doubt about which way stock is moving. Per the
 * project's inventory rules, distinguishing IN vs OUT must be obvious in
 * the UI, not just in code.
 *
 * Props:
 *   - mode: "add" | "deduct"
 *   - product: the row being adjusted (used for header + stock preview)
 *   - onSubmit({ quantity }) -> Promise
 *
 * Submit is debounced by `submitting` to prevent double-submits — bad
 * input here corrupts business data.
 */
export default function StockAdjustModal({
  open,
  onClose,
  onSubmit,
  product = null,
  mode = "add",
}) {
  const isAdd = mode === "add";
  const [quantity, setQuantity] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setQuantity("");
    setError("");
    setSubmitting(false);
  }, [open, product, mode]);

  const qtyNum = Number(quantity);
  const qtyValid =
    quantity !== "" && Number.isInteger(qtyNum) && qtyNum > 0;

  const currentStock = Number(product?.stock ?? 0);
  const projected = isAdd
    ? currentStock + (qtyValid ? qtyNum : 0)
    : currentStock - (qtyValid ? qtyNum : 0);
  // Block deducts that would go negative — backend should also reject,
  // but catching it client-side keeps the round-trip cost off the user.
  const wouldGoNegative = !isAdd && qtyValid && projected < 0;

  const canSubmit = qtyValid && !wouldGoNegative && !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      await onSubmit?.({ quantity: qtyNum });
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Something went wrong. Please try again.";
      setError(msg);
      setSubmitting(false);
    }
  };

  const accent = isAdd
    ? {
        ring: "ring-emerald-500/20",
        text: "text-emerald-400",
        bgSoft: "bg-emerald-500/10",
        btn: "bg-emerald-500 hover:bg-emerald-400 text-on-gold",
        btnRing: "focus-visible:ring-emerald-400/50",
        Icon: PackagePlus, // inventory IN
        verb: "Add stock",
        verbDoing: "Adding...",
      }
    : {
        ring: "ring-amber-500/20",
        text: "text-amber-400",
        bgSoft: "bg-amber-500/10",
        btn: "bg-amber-500 hover:bg-amber-400 text-on-gold",
        btnRing: "focus-visible:ring-amber-400/50",
        Icon: PackageMinus, // inventory OUT
        verb: "Deduct stock",
        verbDoing: "Deducting...",
      };
  const Icon = accent.Icon;

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title={isAdd ? "Add stock" : "Deduct stock"}
      description={
        isAdd
          ? "Record a stock-in adjustment for this product."
          : "Record a stock-out adjustment for this product."
      }
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {/* Product summary card */}
        {product && (
          <div className="flex items-center gap-3 px-3.5 py-3 rounded-lg border border-silver-900/60 bg-brand-900/40">
            <div
              className={clsx(
                "w-9 h-9 rounded-md flex items-center justify-center shrink-0 ring-1",
                accent.bgSoft,
                accent.ring
              )}
            >
              <Icon className={clsx("w-4 h-4", accent.text)} strokeWidth={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-silver-200 truncate">
                {product.product_name}
              </p>
              <p className="text-[11px] text-silver-600 truncate">
                {product.model_name || "—"} · {product.category_name || product.category || "—"}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] uppercase tracking-wider text-silver-600">
                Current
              </p>
              <p className="text-sm font-semibold text-silver-200 tabular-nums">
                {currentStock}
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Quantity */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Quantity
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <Hash className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
            </div>
            <input
              type="number"
              autoFocus
              inputMode="numeric"
              step="1"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="0"
              disabled={submitting}
              className={clsx(
                "block w-full rounded-lg border bg-brand-900/60 pl-10 pr-4 py-2.5",
                "text-sm text-silver-200 placeholder:text-silver-700 tabular-nums",
                "border-silver-900/80 hover:border-silver-800",
                "focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
                "transition-colors duration-150",
                "disabled:opacity-60 disabled:cursor-not-allowed"
              )}
            />
          </div>
          {/* Live preview of the resulting stock */}
          {qtyValid && (
            <div className="mt-2 flex items-center gap-2 text-[11px]">
              <span className="text-silver-600">
                After this {isAdd ? "addition" : "deduction"}:
              </span>
              <span
                className={clsx(
                  "px-1.5 py-0.5 rounded font-semibold tabular-nums",
                  wouldGoNegative
                    ? "bg-red-500/10 text-red-400"
                    : `${accent.bgSoft} ${accent.text}`
                )}
              >
                {projected}
              </span>
            </div>
          )}
          {wouldGoNegative && (
            <div className="mt-2 flex items-start gap-1.5 text-[11px] text-red-400">
              <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" strokeWidth={2} />
              <span>
                Cannot deduct more than the current stock ({currentStock}).
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 -mx-5 -mb-5 px-5 py-4 mt-5 border-t border-silver-900/60 bg-brand-900/30 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 rounded-lg text-sm font-medium text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className={clsx(
              "px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150 active:scale-[0.98]",
              accent.btn,
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-800",
              accent.btnRing,
              "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            )}
          >
            {submitting ? (
              <span className="inline-flex items-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {accent.verbDoing}
              </span>
            ) : (
              accent.verb
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
