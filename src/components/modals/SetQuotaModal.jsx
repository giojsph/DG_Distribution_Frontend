import { useEffect, useState } from "react";
import { Calendar, Target, AlertCircle } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";
import useSetQuota from "../../hooks/useSetQuota";
import useUserQuotaProgress from "../../hooks/useUserQuotaProgress";
import { toManilaEndOfDayISOString, toManilaStartOfDayISOString } from "../../utils/date";

/**
 * Set (or update, if the exact same period already exists) a sales
 * target for one agent. Shows their existing quota periods for context
 * so an admin doesn't have to guess before adding an overlapping one —
 * the backend uniques on (user_id, period_start, period_end), it doesn't
 * reject overlaps outright.
 */
export default function SetQuotaModal({ open, agent, onClose, onSuccess }) {
  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [error, setError] = useState("");

  const existingQuery = useUserQuotaProgress(open ? agent?.id ?? agent?._id : undefined);
  const mutation = useSetQuota({
    onSuccess: (data) => {
      setError("");
      onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.response?.data?.error;
      setError(msg || "Unable to save quota. Please try again.");
    },
  });

  useEffect(() => {
    if (!open) return;
    setPeriodStart("");
    setPeriodEnd("");
    setTargetAmount("");
    setError("");
    mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, agent?.id]);

  const targetNum = Number(targetAmount);
  const datesValid = periodStart && periodEnd && periodEnd >= periodStart;
  const canSubmit =
    Boolean(agent) &&
    datesValid &&
    Number.isFinite(targetNum) &&
    targetNum > 0 &&
    !mutation.isPending;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError("");
    mutation.mutate({
      userId: agent.id ?? agent._id,
      periodStart: toManilaStartOfDayISOString(periodStart),
      periodEnd: toManilaEndOfDayISOString(periodEnd),
      targetAmount: targetNum,
    });
  };

  const existing = existingQuery.data?.data ?? [];

  return (
    <Modal
      open={open}
      onClose={mutation.isPending ? undefined : onClose}
      title="Set sales quota"
      description={agent ? `Assign a target period for ${agent.name || agent.email}.` : undefined}
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-silver-300 mb-1.5">
              Period start
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
              <input
                type="date"
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                disabled={mutation.isPending}
                className={fieldCls}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-silver-300 mb-1.5">
              Period end
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
              <input
                type="date"
                value={periodEnd}
                min={periodStart || undefined}
                onChange={(e) => setPeriodEnd(e.target.value)}
                disabled={mutation.isPending}
                className={fieldCls}
              />
            </div>
          </div>
        </div>
        {periodStart && periodEnd && periodEnd < periodStart && (
          <p className="text-[11px] text-red-400 -mt-2">Period end must be on or after the start date.</p>
        )}

        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Target amount
          </label>
          <div className="relative">
            <Target className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-silver-600" />
            <input
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              placeholder="e.g. 20000"
              disabled={mutation.isPending}
              className={clsx(fieldCls, "pl-10")}
            />
          </div>
        </div>

        {existing.length > 0 && (
          <div>
            <p className="text-[11px] text-silver-600 mb-1.5">Existing periods for this agent</p>
            <div className="space-y-1.5 max-h-28 overflow-y-auto">
              {existing.map((q) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between text-[11px] text-silver-500 px-2.5 py-1.5 rounded-md bg-brand-900/40"
                >
                  <span>
                    {formatDate(q.period_start)} — {formatDate(q.period_end)}
                  </span>
                  <span className="tabular-nums">₱{Number(q.target_amount ?? 0).toFixed(0)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 -mx-5 -mb-5 px-5 py-4 mt-5 border-t border-silver-900/60 bg-brand-900/30 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            disabled={mutation.isPending}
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
            {mutation.isPending ? "Saving..." : "Save quota"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

const fieldCls = clsx(
  "block w-full rounded-lg border bg-brand-900/60 pl-9 pr-3 py-2.5",
  "text-sm text-silver-200 placeholder:text-silver-700",
  "border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
  "transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed [color-scheme:dark]"
);

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  // Manila calendar day, to match how the period was entered.
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Manila",
  });
}
