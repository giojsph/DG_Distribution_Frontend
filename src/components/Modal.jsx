import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import clsx from "clsx";

/**
 * Reusable centered modal. Renders into document.body via portal so it
 * escapes any transformed/overflow-hidden ancestors. Handles ESC and
 * click-outside-to-close.
 */
export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = "max-w-[500px]",
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    // Prevent background scroll while modal is open
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? "modal-title" : undefined}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-backdrop-in"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      {/* Panel */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={clsx(
          "relative w-full rounded-xl border border-silver-900/80 bg-brand-800 shadow-2xl",
          "animate-modal-in",
          maxWidth
        )}
      >
        {(title || onClose) && (
          <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-silver-900/60">
            <div className="min-w-0">
              {title && (
                <h2
                  id="modal-title"
                  className="text-base font-semibold text-silver-200 tracking-tight"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p className="text-xs text-silver-500 mt-0.5">{description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 -mr-1 -mt-1 text-silver-600 hover:text-silver-300 hover:bg-silver-900/50 rounded-md transition-colors shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body
  );
}
