import { useState } from "react";
import { Hash, PackageCheck, PackageX, Trash2 } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";

const ACTIONS = [
  {
    value: "MARK_BAD",
    label: "Mark as bad",
    hint: "Damaged or unsellable — moves it out of good stock.",
    Icon: PackageX,
    from: "good",
    btn: "bg-amber-500 hover:bg-amber-400 text-on-gold",
  },
  {
    value: "RESTORE",
    label: "Restore to good",
    hint: "Checked and sellable again — moves it back to good stock.",
    Icon: PackageCheck,
    from: "bad",
    btn: "bg-emerald-500 hover:bg-emerald-400 text-on-gold",
  },
  {
    value: "WRITE_OFF",
    label: "Write off",
    hint: "Discard bad stock for good. Good stock is not affected.",
    Icon: Trash2,
    from: "bad",
    btn: "bg-red-500 hover:bg-red-400 text-on-gold",
  },
];

/**
 * Move a product's stock between the good and bad buckets. Good stock is
 * what can be sold and drives low-stock alerts; bad stock is held apart
 * until it is restored or written off.
 *
 * onSubmit({ action, quantity }) returns a Promise. Mount it with `key={product?.id}` so the
 * form starts fresh for each product.
 */
export default function BadStockModal({ open, onClose, onSubmit, product = null }) {
  const [action, setAction] = useState("MARK_BAD");
  const [quantity, setQuantity] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const good = Number(product?.stock ?? 0);
  const bad = Number(product?.bad_stock ?? 0);
  const current = ACTIONS.find((a) => a.value === action);
  const available = current.from === "good" ? good : bad;

  const qtyNum = Number(quantity);
  const qtyValid = quantity !== "" && Number.isInteger(qtyNum) && qtyNum > 0;
  const tooMany = qtyValid && qtyNum > available;
  const canSubmit = qtyValid && !tooMany && !submitting;

  const afterGood = good + (!qtyValid ? 0 : action === "MARK_BAD" ? -qtyNum : action === "RESTORE" ? qtyNum : 0);
  const afterBad = bad + (!qtyValid ? 0 : action === "MARK_BAD" ? qtyNum : -qtyNum);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      await onSubmit?.({ action, quantity: qtyNum });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Something went wrong. Please try again."
      );
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title="Good & bad stock"
      description={product ? `${product.product_name} — move stock between good and bad.` : undefined}
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-silver-900/60 bg-brand-900/40 px-3.5 py-3">
            <p className="text-[10px] uppercase tracking-wider text-silver-600">Good stock</p>
            <p className="text-lg font-semibold text-emerald-400 tabular-nums">{good}</p>
          </div>
          <div className="rounded-lg border border-silver-900/60 bg-brand-900/40 px-3.5 py-3">
            <p className="text-[10px] uppercase tracking-wider text-silver-600">Bad stock</p>
            <p className="text-lg font-semibold text-amber-400 tabular-nums">{bad}</p>
          </div>
        </div>

        {error && (
          <div className="px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            {error}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          {ACTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setAction(opt.value)}
              disabled={submitting}
              aria-pressed={action === opt.value}
              className={clsx(
                "flex flex-col items-center gap-1 rounded-lg px-2 py-2.5 text-xs font-medium ring-1 transition-colors",
                action === opt.value
                  ? "ring-gold-400/60 bg-gold-400/10 text-gold-400"
                  : "ring-silver-900/80 text-silver-400 hover:text-silver-200 hover:bg-silver-900/40"
              )}
            >
              <opt.Icon className="w-4 h-4" strokeWidth={1.75} />
              {opt.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-silver-600 -mt-2">{current.hint}</p>

        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Quantity <span className="text-silver-600 font-normal">· up to {available}</span>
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
                "disabled:opacity-60 disabled:cursor-not-allowed"
              )}
            />
          </div>
          {tooMany && (
            <p className="mt-2 text-[11px] text-red-400">
              Only {available} {current.from} unit{available === 1 ? "" : "s"} available.
            </p>
          )}
          {qtyValid && !tooMany && (
            <p className="mt-2 text-[11px] text-silver-600">
              After this: good <span className="text-silver-300 tabular-nums">{afterGood}</span> · bad{" "}
              <span className="text-silver-300 tabular-nums">{afterBad}</span>
            </p>
          )}
        </div>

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
              current.btn,
              "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            )}
          >
            {submitting ? "Saving..." : current.label}
          </button>
        </div>
      </form>
    </Modal>
  );
}
