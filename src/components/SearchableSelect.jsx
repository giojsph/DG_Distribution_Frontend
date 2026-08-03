import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import clsx from "clsx";

/**
 * Minimal searchable dropdown. Native <select> can't filter, and pulling
 * in a full headless-ui / combobox library is overkill for the few forms
 * that need this. Keep it focused: button, panel, search input, list.
 *
 * Options shape: [{ value, label }]. Value is whatever the form needs
 * (typically an id string), label is what's rendered.
 *
 * Accessibility note: this isn't a fully ARIA-compliant combobox — it's
 * an opinionated UI primitive for this codebase. Good enough for forms;
 * upgrade to a headless library if we ever need full screen-reader
 * support for this control.
 */
export default function SearchableSelect({
  value,
  onChange,
  options = [],
  placeholder = "Select...",
  disabled = false,
  leadingIcon: LeadingIcon,
  emptyText = "No matches",
  className,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  const selected = options.find((o) => o.value === value);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  // Reset the search query each time the panel opens so the user starts
  // from a clean slate, and focus the input so they can type immediately.
  useEffect(() => {
    if (!open) return;
    setQuery("");
    // defer until after the panel mounts
    const t = setTimeout(() => inputRef.current?.focus(), 0);
    return () => clearTimeout(t);
  }, [open]);

  // Close on outside click + ESC
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (!wrapperRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = (opt) => {
    onChange?.(opt.value);
    setOpen(false);
  };

  const handleInputKey = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (filtered.length > 0) pick(filtered[0]);
    }
  };

  return (
    <div ref={wrapperRef} className={clsx("relative", className)}>
      {/* Trigger — styled to match the existing inputs in this app */}
      <button
        type="button"
        onClick={() => !disabled && setOpen((v) => !v)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={clsx(
          "w-full flex items-center gap-2 rounded-lg border bg-brand-900/60 py-2.5 pr-3",
          LeadingIcon ? "pl-10" : "pl-4",
          "text-sm text-left",
          "border-silver-900/80 hover:border-silver-800",
          "focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
          "transition-colors duration-150",
          "disabled:opacity-60 disabled:cursor-not-allowed"
        )}
      >
        {LeadingIcon && (
          <LeadingIcon
            className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-silver-600 pointer-events-none"
            strokeWidth={1.5}
          />
        )}
        <span
          className={clsx(
            "flex-1 truncate",
            selected ? "text-silver-200" : "text-silver-700"
          )}
        >
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={clsx(
            "w-3.5 h-3.5 text-silver-600 shrink-0 transition-transform duration-200",
            open && "rotate-180"
          )}
          strokeWidth={2}
        />
      </button>

      {/* Panel */}
      {open && (
        <div
          className={clsx(
            "absolute z-50 mt-1.5 w-full rounded-lg border border-silver-900/80 bg-brand-800 shadow-2xl",
            "overflow-hidden animate-fade-in"
          )}
        >
          <div className="relative border-b border-silver-900/60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleInputKey}
              placeholder="Search..."
              className={clsx(
                "w-full bg-transparent pl-8 pr-3 py-2 text-sm text-silver-200",
                "placeholder:text-silver-700 focus:outline-none"
              )}
            />
          </div>

          <ul role="listbox" className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-silver-600">{emptyText}</li>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <li
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => pick(opt)}
                    className={clsx(
                      "flex items-center gap-2 px-3 py-1.5 text-sm cursor-pointer transition-colors",
                      isSelected
                        ? "bg-gold-400/10 text-gold-400"
                        : "text-silver-300 hover:bg-silver-900/40 hover:text-silver-200"
                    )}
                  >
                    <span className="flex-1 truncate">{opt.label}</span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
