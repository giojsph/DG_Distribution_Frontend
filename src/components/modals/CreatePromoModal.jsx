import { useEffect, useState } from "react";
import { Tag, Percent, DollarSign, Hash, Calendar } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";

export const DISCOUNT_TYPES = [
  { value: "PERCENTAGE", label: "Percentage" },
  { value: "FIXED_AMOUNT", label: "Fixed amount" },
];

/**
 * Create-promo modal. Currently create-only.
 *
 * `discountType` is a segmented button — clearer than a dropdown for a
 * binary, mutually-exclusive choice that affects how the value field
 * reads (% vs money). Switching the type keeps any value already typed,
 * since "10" is meaningful in both modes; the user can correct if their
 * intent differs.
 */
export default function CreatePromoModal({ open, onClose, onSubmit }) {
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("");
  const [maxUsage, setMaxUsage] = useState("");
  const [expiresAt, setExpiresAt] = useState(""); // datetime-local string
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setCode("");
    setDiscountType("PERCENTAGE");
    setDiscountValue("");
    setMaxUsage("");
    setExpiresAt("");
    setError("");
    setSubmitting(false);
  }, [open]);

  const trimmedCode = code.trim();
  const valueNum = Number(discountValue);
  const maxNum = Number(maxUsage);

  const valueValid =
    discountValue !== "" && Number.isFinite(valueNum) && valueNum > 0 &&
    (discountType !== "PERCENTAGE" || valueNum <= 100);
  const maxValid =
    maxUsage !== "" && Number.isInteger(maxNum) && maxNum > 0;
  const expiresValid = expiresAt !== "" && !isNaN(new Date(expiresAt).getTime());
  const expiresInFuture =
    expiresValid && new Date(expiresAt).getTime() > Date.now();

  const canSubmit =
    trimmedCode.length > 0 &&
    valueValid &&
    maxValid &&
    expiresValid &&
    expiresInFuture &&
    !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      await onSubmit?.({
        // Codes are case-insensitive on most platforms; normalize to
        // upper-case so duplicate detection isn't fooled by casing.
        code: trimmedCode.toUpperCase(),
        discountType,
        // Round percentage to whole-tenths and money to cents.
        discountValue:
          discountType === "PERCENTAGE"
            ? Math.round(valueNum * 10) / 10
            : Math.round(valueNum * 100) / 100,
        maxUsage: maxNum,
        // datetime-local has no zone — treat as local, convert to ISO-8601 UTC.
        expiresAt: new Date(expiresAt).toISOString(),
      });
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

  const ValueIcon = discountType === "PERCENTAGE" ? Percent : DollarSign;

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title="Create promo code"
      description="Add a new discount code with usage limit and expiry."
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Code */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Promo code
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <Tag className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
            </div>
            <input
              type="text"
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. WELCOME10"
              disabled={submitting}
              className={clsx(fieldCls, "uppercase tracking-wider font-mono")}
            />
          </div>
        </div>

        {/* Discount type — segmented */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Discount type
          </label>
          <div
            role="radiogroup"
            className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-silver-900/80 bg-brand-900/60"
          >
            {DISCOUNT_TYPES.map((t) => {
              const selected = discountType === t.value;
              const Icon = t.value === "PERCENTAGE" ? Percent : DollarSign;
              return (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setDiscountType(t.value)}
                  disabled={submitting}
                  className={clsx(
                    "inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all duration-150",
                    selected
                      ? "bg-gold-400 text-on-gold shadow-sm"
                      : "text-silver-400 hover:text-silver-200 hover:bg-silver-900/40",
                    "disabled:opacity-60 disabled:cursor-not-allowed"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Discount value */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            {discountType === "PERCENTAGE" ? "Discount percent" : "Discount amount"}
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <ValueIcon className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
            </div>
            <input
              type="number"
              inputMode="decimal"
              step={discountType === "PERCENTAGE" ? "0.1" : "0.01"}
              min="0"
              max={discountType === "PERCENTAGE" ? "100" : undefined}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder={discountType === "PERCENTAGE" ? "10" : "10.00"}
              disabled={submitting}
              className={fieldCls}
            />
          </div>
          {discountType === "PERCENTAGE" && discountValue && valueNum > 100 && (
            <p className="mt-1 text-[11px] text-red-400">
              Percentage can't exceed 100.
            </p>
          )}
        </div>

        {/* Max usage */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Max usage
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <Hash className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
            </div>
            <input
              type="number"
              inputMode="numeric"
              step="1"
              min="1"
              value={maxUsage}
              onChange={(e) => setMaxUsage(e.target.value)}
              placeholder="100"
              disabled={submitting}
              className={fieldCls}
            />
          </div>
        </div>

        {/* Expiry */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Expires at
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <Calendar className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
            </div>
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              disabled={submitting}
              className={fieldCls}
            />
          </div>
          {expiresValid && !expiresInFuture && (
            <p className="mt-1 text-[11px] text-red-400">
              Expiry must be in the future.
            </p>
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
              "px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150",
              "bg-gold-400 text-on-gold hover:bg-gold-300 active:scale-[0.98]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-800",
              "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            )}
          >
            {submitting ? (
              <span className="inline-flex items-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Creating...
              </span>
            ) : (
              "Create promo"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}

const fieldCls = clsx(
  "block w-full rounded-lg border bg-brand-900/60 pl-10 pr-4 py-2.5",
  "text-sm text-silver-200 placeholder:text-silver-700",
  "border-silver-900/80 hover:border-silver-800",
  "focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
  "transition-colors duration-150",
  "disabled:opacity-60 disabled:cursor-not-allowed",
  // datetime-local picker indicator — keep it visible on dark bg
  "[color-scheme:dark]"
);
