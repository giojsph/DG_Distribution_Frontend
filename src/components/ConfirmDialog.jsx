import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import clsx from "clsx";
import Modal from "./Modal";

/**
 * Reusable confirmation dialog for destructive actions. `onConfirm` may
 * return a Promise; the button shows a loading state until it settles.
 */
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Are you sure?",
  message = "This action cannot be undone.",
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  variant = "danger",
}) {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm?.();
    } finally {
      setLoading(false);
    }
  };

  const isDanger = variant === "danger";

  return (
    <Modal open={open} onClose={loading ? undefined : onClose} maxWidth="max-w-[420px]">
      <div className="p-5">
        <div className="flex items-start gap-3.5">
          <div
            className={clsx(
              "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
              isDanger ? "bg-red-500/10" : "bg-gold-400/10"
            )}
          >
            <AlertTriangle
              className={clsx(
                "w-5 h-5",
                isDanger ? "text-red-400" : "text-gold-400"
              )}
              strokeWidth={1.75}
            />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-silver-200 tracking-tight">
              {title}
            </h3>
            <p className="text-sm text-silver-500 mt-1 leading-relaxed">
              {message}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-silver-900/60 bg-brand-900/30 rounded-b-xl">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="px-4 py-2 rounded-lg text-sm font-medium text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 transition-colors disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={loading}
          className={clsx(
            "px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150 active:scale-[0.98]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-800",
            isDanger
              ? "bg-red-500/90 text-white hover:bg-red-500 focus-visible:ring-red-500/50"
              : "bg-gold-400 text-on-gold hover:bg-gold-300 focus-visible:ring-gold-400/50",
            "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
          )}
        >
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Working...
            </span>
          ) : (
            confirmLabel
          )}
        </button>
      </div>
    </Modal>
  );
}
