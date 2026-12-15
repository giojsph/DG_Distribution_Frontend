import clsx from "clsx";
import { ORDER_STATUSES } from "../utils/orderStatus";

const STYLES = {
  OPEN: "bg-amber-500/10 text-amber-400",
  IN_TRANSIT: "bg-sky-500/10 text-sky-400",
  DELIVERED: "bg-emerald-500/10 text-emerald-400",
};

/** Order fulfilment status pill. Orders from before statuses existed read as Open. */
export default function OrderStatusBadge({ status, className }) {
  const value = ORDER_STATUSES.some((s) => s.value === status) ? status : "OPEN";
  const meta = ORDER_STATUSES.find((s) => s.value === value);
  return (
    <span
      className={clsx(
        "inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold uppercase tracking-wide whitespace-nowrap",
        STYLES[value],
        className
      )}
      title={meta.hint}
    >
      {meta.label}
    </span>
  );
}
