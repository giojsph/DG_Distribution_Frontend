import { useEffect } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import clsx from "clsx";

/**
 * Controlled toast — parent owns open state. Auto-dismisses after `duration` ms.
 * Renders fixed-position top-right.
 */
export default function Toast({
  open,
  onClose,
  message,
  variant = "success",
  duration = 3500,
}) {
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => onClose?.(), duration);
    return () => clearTimeout(t);
  }, [open, duration, onClose]);

  if (!open) return null;

  const Icon = variant === "error" ? AlertCircle : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 right-4 z-[200] animate-toast-in"
    >
      <div
        className={clsx(
          "flex items-start gap-2.5 pl-3.5 pr-2 py-2.5 rounded-lg border shadow-xl min-w-[280px] max-w-sm",
          "bg-brand-800",
          variant === "success" && "border-emerald-500/30",
          variant === "error" && "border-red-500/30"
        )}
      >
        <Icon
          className={clsx(
            "w-4 h-4 shrink-0 mt-0.5",
            variant === "success" && "text-emerald-400",
            variant === "error" && "text-red-400"
          )}
          strokeWidth={1.5}
        />
        <p className="text-sm text-silver-200 flex-1 leading-snug">{message}</p>
        <button
          onClick={onClose}
          className="p-0.5 text-silver-600 hover:text-silver-300 transition-colors shrink-0"
          aria-label="Dismiss"
        >
          <X className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
