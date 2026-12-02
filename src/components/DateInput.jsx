import clsx from "clsx";

/**
 * Compact date field for toolbars/filter bars — value is a YYYY-MM-DD
 * string (or ""). Chrome only opens its picker from the tiny calendar
 * glyph, so `showPicker()` on click makes the whole field clickable;
 * wrapped in try/catch because unsupported browsers throw rather than
 * no-op.
 */
export default function DateInput({ label, value, onChange, min, max, className }) {
  return (
    <input
      type="date"
      aria-label={label}
      value={value}
      min={min}
      max={max}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => {
        try {
          e.currentTarget.showPicker?.();
        } catch {
          /* older browser — fall back to native behavior */
        }
      }}
      className={clsx(
        "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs cursor-pointer",
        "text-silver-300 px-2 py-1",
        "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
        "transition-colors [color-scheme:dark]",
        className
      )}
    />
  );
}
