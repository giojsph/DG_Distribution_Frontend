import { useEffect, useState } from "react";
import { Barcode, Boxes } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";

/**
 * Edit a product's case code and barcode (admin inventory screen). Both
 * are optional and unique across products; clearing a field removes the
 * code.
 *
 * onSubmit({ caseCode, barcode }) returns a Promise — each is the trimmed
 * text, or null when the field was emptied. The modal drives loading +
 * inline error from it.
 */
export default function EditIdentifiersModal({ open, product, onClose, onSubmit }) {
  const [caseCode, setCaseCode] = useState("");
  const [barcode, setBarcode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setCaseCode(product?.case_code ?? "");
    setBarcode(product?.barcode ?? "");
    setError("");
    setSubmitting(false);
  }, [open, product]);

  const nextCase = caseCode.trim();
  const nextBarcode = barcode.trim();
  const changed =
    nextCase !== (product?.case_code ?? "") || nextBarcode !== (product?.barcode ?? "");
  const canSubmit = Boolean(product) && changed && !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      await onSubmit?.({ caseCode: nextCase || null, barcode: nextBarcode || null });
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

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title="Case code & barcode"
      description={product ? product.product_name : undefined}
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            {error}
          </div>
        )}

        <Field
          label="Case code"
          icon={Boxes}
          value={caseCode}
          onChange={setCaseCode}
          placeholder="e.g. CASE-000123"
          autoFocus
          disabled={submitting}
        />
        <Field
          label="Barcode"
          icon={Barcode}
          value={barcode}
          onChange={setBarcode}
          placeholder="e.g. 4806512345678"
          disabled={submitting}
        />
        <p className="text-[11px] text-silver-700 -mt-1">
          Each code can belong to one product only. Leave a field empty to remove its code.
        </p>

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
            {submitting ? "Saving..." : "Save codes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Field({ label, icon: Icon, value, onChange, placeholder, autoFocus, disabled }) {
  return (
    <div>
      <label className="block text-sm font-medium text-silver-300 mb-1.5">{label}</label>
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
          <Icon className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
        </div>
        <input
          type="text"
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={clsx(
            "block w-full rounded-lg border bg-brand-900/60 pl-10 pr-4 py-2.5 font-mono",
            "text-sm text-silver-200 placeholder:text-silver-700 placeholder:font-sans",
            "border-silver-900/80 hover:border-silver-800",
            "focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
            "transition-colors duration-150",
            "disabled:opacity-60 disabled:cursor-not-allowed"
          )}
        />
      </div>
    </div>
  );
}
