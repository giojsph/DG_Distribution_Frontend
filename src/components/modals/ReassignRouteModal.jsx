import { useEffect, useState } from "react";
import { User, Store, Calendar, AlertCircle } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";
import SearchableSelect from "../SearchableSelect";
import useReassignRoute from "../../hooks/useReassignRoute";
import { todayDateString, toMidnightUtcISOString } from "../../utils/date";

/**
 * Move an assigned visit to a different agent, store, and/or date. Only
 * meaningful for a visit that hasn't started yet — the backend rejects
 * reassigning one with a time_in/time_out already set, so the caller
 * (StoreVisitationsPage) only offers this action for "NOT VISITED" rows.
 */
export default function ReassignRouteModal({ open, visit, agents = [], customers = [], onClose, onSuccess }) {
  const [userId, setUserId] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [dateString, setDateString] = useState("");
  const [error, setError] = useState("");

  const mutation = useReassignRoute({
    onSuccess: (data) => {
      setError("");
      onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.response?.data?.error;
      setError(msg || "Unable to reassign this route. Please try again.");
    },
  });

  useEffect(() => {
    if (open && visit) {
      setUserId(visit.user_id || "");
      setCustomerId(visit.customer_id || "");
      setDateString(visit.visit_date ? visit.visit_date.slice(0, 10) : "");
      setError("");
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, visit?.id]);

  const agentOptions = agents.map((a) => ({ value: a.id, label: a.label }));
  const customerOptions = customers.map((c) => ({ value: c.id, label: c.label }));

  const canSubmit = Boolean(visit) && userId && customerId && dateString && !mutation.isPending;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError("");
    mutation.mutate({
      id: visit.id,
      userId,
      customerId,
      visitDate: toMidnightUtcISOString(dateString),
    });
  };

  return (
    <Modal
      open={open}
      onClose={mutation.isPending ? undefined : onClose}
      title="Reassign route"
      description={visit ? `Currently: ${visit.store_name} — ${formatDate(visit.visit_date)}` : undefined}
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">Agent</label>
          <SearchableSelect
            value={userId}
            onChange={setUserId}
            options={agentOptions}
            placeholder="Select an agent"
            disabled={mutation.isPending}
            leadingIcon={User}
            emptyText="No agents match"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">Store</label>
          <SearchableSelect
            value={customerId}
            onChange={setCustomerId}
            options={customerOptions}
            placeholder="Select a store"
            disabled={mutation.isPending}
            leadingIcon={Store}
            emptyText="No stores match"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">Visit date</label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <Calendar className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
            </div>
            <input
              type="date"
              value={dateString}
              min={todayDateString()}
              onChange={(e) => setDateString(e.target.value)}
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker?.();
                } catch {
                  /* older browser */
                }
              }}
              disabled={mutation.isPending}
              className={clsx(
                "block w-full rounded-lg border bg-brand-900/60 pl-10 pr-4 py-2.5 cursor-pointer",
                "text-sm text-silver-200",
                "border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
                "transition-colors duration-150 [color-scheme:dark] disabled:opacity-60 disabled:cursor-not-allowed"
              )}
            />
          </div>
        </div>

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
            {mutation.isPending ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
