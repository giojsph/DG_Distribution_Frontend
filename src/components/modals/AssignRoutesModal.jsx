import { useEffect, useMemo, useState } from "react";
import { User, Store, Calendar, Plus, Trash2, AlertCircle, Map as MapIcon } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";
import SearchableSelect from "../SearchableSelect";
import { todayDateString, toMidnightUtcISOString } from "../../utils/date";

/**
 * Assign-routes modal.
 *
 * `agents` is the pre-filtered list of USER-role accounts (admins are
 * excluded by the caller). `customers` is the live customer directory.
 * Both arrive as `[{ id, label, sublabel? }]` so the modal stays dumb
 * about formatting.
 *
 * Two ways to build a route:
 *   - "By store": hand-pick customers and dates (repeatable rows).
 *   - "By territory": pick an area and one date — the backend queues a
 *     visit to every active store in that territory. `territories` is
 *     `[{ territory, store_count }]` from GET /api/customer/territories.
 *
 * onSubmit is called with one of:
 *   { userId, visits: [{ customer_id, visit_date }] }
 *   { userId, territory, visitDate }
 * and returns a Promise; the modal drives loading + inline error from it.
 */
export default function AssignRoutesModal({
  open,
  onClose,
  onSubmit,
  agents = [],
  customers = [],
  territories = [],
}) {
  const [userId, setUserId] = useState("");
  const [mode, setMode] = useState("stores"); // "stores" | "territory"
  const [territory, setTerritory] = useState("");
  const [territoryDate, setTerritoryDate] = useState("");
  // Each row: { id (local), customerId, dateString } where dateString is
  // YYYY-MM-DD from a <input type="date">.
  const [visits, setVisits] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Reset (and seed with one blank visit row) every time the modal
  // re-opens.
  useEffect(() => {
    if (!open) return;
    setUserId("");
    setMode("stores");
    setTerritory("");
    setTerritoryDate("");
    setVisits([blankVisit()]);
    setError("");
    setSubmitting(false);
  }, [open]);

  const agentOptions = useMemo(
    () => agents.map((a) => ({ value: a.id, label: a.label })),
    [agents]
  );
  const customerOptions = useMemo(
    () => customers.map((c) => ({ value: c.id, label: c.label })),
    [customers]
  );
  const territoryOptions = useMemo(
    () =>
      territories.map((t) => ({
        value: t.territory,
        label: `${t.territory} — ${t.store_count} store${t.store_count === 1 ? "" : "s"}`,
      })),
    [territories]
  );
  const selectedTerritory = territories.find((t) => t.territory === territory);

  const updateVisit = (id, patch) =>
    setVisits((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  const addVisit = () => setVisits((prev) => [...prev, blankVisit()]);
  const removeVisit = (id) =>
    setVisits((prev) => (prev.length > 1 ? prev.filter((v) => v.id !== id) : prev));

  // Each row is "complete" when both a customer and a date are picked.
  const completeVisits = visits.filter((v) => v.customerId && v.dateString);

  // Soft duplicate guard — same agent shouldn't get the same customer
  // twice on the same date in one batch. Backend should also reject,
  // but catching it client-side avoids a wasted round-trip and keeps the
  // error inline rather than as a server-shaped toast.
  const duplicateRows = useMemo(() => {
    const seen = new Map();
    const dups = new Set();
    for (const v of completeVisits) {
      const key = `${v.customerId}|${v.dateString}`;
      if (seen.has(key)) {
        dups.add(v.id);
        dups.add(seen.get(key));
      } else {
        seen.set(key, v.id);
      }
    }
    return dups;
  }, [completeVisits]);

  const canSubmit =
    userId.length > 0 &&
    !submitting &&
    (mode === "territory"
      ? territory.length > 0 && territoryDate.length > 0
      : completeVisits.length > 0 && duplicateRows.size === 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      if (mode === "territory") {
        await onSubmit?.({
          userId,
          territory,
          visitDate: toMidnightUtcISOString(territoryDate),
        });
      } else {
        await onSubmit?.({
          userId,
          visits: completeVisits.map((v) => ({
            customer_id: v.customerId,
            visit_date: toMidnightUtcISOString(v.dateString),
          })),
        });
      }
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
      title="Assign routes"
      description="Pick an agent and queue visits — by store, or a whole territory at once."
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Agent */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Agent
          </label>
          <SearchableSelect
            value={userId}
            onChange={setUserId}
            options={agentOptions}
            placeholder={
              agents.length === 0 ? "No agents available" : "Select an agent"
            }
            disabled={submitting || agents.length === 0}
            leadingIcon={User}
            emptyText="No agents match"
          />
          {agents.length === 0 && (
            <p className="text-[11px] text-silver-700 mt-1">
              Only USER-role accounts can be assigned routes. Create one in
              Users &amp; Roles first.
            </p>
          )}
        </div>

        {/* Mode — individual stores vs. a whole territory */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Assign by
          </label>
          <div
            role="radiogroup"
            className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-silver-900/80 bg-brand-900/60"
          >
            {[
              { value: "stores", label: "Store", icon: Store },
              { value: "territory", label: "Territory / area", icon: MapIcon },
            ].map((opt) => {
              const selected = mode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setMode(opt.value)}
                  disabled={submitting}
                  className={clsx(
                    "inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-all duration-150",
                    selected
                      ? "bg-gold-400 text-on-gold shadow-sm"
                      : "text-silver-400 hover:text-silver-200 hover:bg-silver-900/40",
                    "disabled:opacity-60 disabled:cursor-not-allowed"
                  )}
                >
                  <opt.icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Territory — one area, one date */}
        {mode === "territory" && (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-silver-300 mb-1.5">
                Territory
              </label>
              <SearchableSelect
                value={territory}
                onChange={setTerritory}
                options={territoryOptions}
                placeholder={
                  territories.length === 0 ? "No territories yet" : "Select a territory"
                }
                disabled={submitting || territories.length === 0}
                leadingIcon={MapIcon}
                emptyText="No territories match"
              />
              {territories.length === 0 && (
                <p className="text-[11px] text-silver-700 mt-1">
                  Set a territory on your customers first (Customers → Edit).
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-silver-300 mb-1.5">
                Visit date
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Calendar className="h-3.5 w-3.5 text-silver-600" strokeWidth={1.5} />
                </div>
                <input
                  type="date"
                  value={territoryDate}
                  onChange={(e) => setTerritoryDate(e.target.value)}
                  onClick={(e) => {
                    try {
                      e.currentTarget.showPicker?.();
                    } catch {
                      /* older browser — fall back to native behavior */
                    }
                  }}
                  min={todayDateString()}
                  disabled={submitting}
                  className={clsx(
                    "block w-full rounded-lg border bg-brand-900/60 pl-9 pr-3 py-2",
                    "text-sm text-silver-200 cursor-pointer",
                    "border-silver-900/80 hover:border-silver-800",
                    "focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
                    "transition-colors duration-150 [color-scheme:dark]",
                    "disabled:opacity-60 disabled:cursor-not-allowed"
                  )}
                />
              </div>
            </div>
            {selectedTerritory && territoryDate && (
              <p className="text-[11px] text-silver-500">
                Queues {selectedTerritory.store_count} visit
                {selectedTerritory.store_count === 1 ? "" : "s"} for this agent.
              </p>
            )}
          </div>
        )}

        {/* Visits — repeatable rows */}
        {mode === "stores" && (
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-sm font-medium text-silver-300">
              Visits
              <span className="ml-1.5 text-[11px] text-silver-700 font-normal">
                {completeVisits.length} of {visits.length} complete
              </span>
            </label>
            <button
              type="button"
              onClick={addVisit}
              disabled={submitting}
              className={clsx(
                "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold",
                "text-gold-400 hover:text-gold-300 hover:bg-gold-400/10 transition-colors",
                "disabled:opacity-40 disabled:cursor-not-allowed"
              )}
            >
              <Plus className="w-3 h-3" strokeWidth={2.5} />
              Add visit
            </button>
          </div>

          <div className="space-y-2">
            {visits.map((v, idx) => {
              const isDup = duplicateRows.has(v.id);
              return (
                <div
                  key={v.id}
                  className={clsx(
                    "rounded-lg border bg-brand-900/30 p-3",
                    isDup
                      ? "border-red-500/40 bg-red-500/[0.04]"
                      : "border-silver-900/60"
                  )}
                >
                  <div className="flex items-start gap-2">
                    {/* Row index badge */}
                    <div className="shrink-0 mt-2 w-5 h-5 rounded bg-brand-800 ring-1 ring-silver-800 flex items-center justify-center">
                      <span className="text-[10px] text-silver-500 font-semibold tabular-nums">
                        {idx + 1}
                      </span>
                    </div>

                    {/* Customer + Date.
                        Both columns get `min-w-0` — without it, CSS Grid
                        refuses to shrink a column below its content's
                        intrinsic min-width, so a long store label pushes
                        the date input off-screen and the customer trigger
                        won't truncate. */}
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_170px] gap-2 min-w-0">
                      <div className="min-w-0">
                        <SearchableSelect
                          value={v.customerId}
                          onChange={(val) => updateVisit(v.id, { customerId: val })}
                          options={customerOptions}
                          placeholder={
                            customers.length === 0
                              ? "No customers"
                              : "Select customer"
                          }
                          disabled={submitting || customers.length === 0}
                          leadingIcon={Store}
                          emptyText="No customers match"
                        />
                      </div>
                      <div className="relative min-w-0">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                          <Calendar className="h-3.5 w-3.5 text-silver-600" strokeWidth={1.5} />
                        </div>
                        <input
                          type="date"
                          value={v.dateString}
                          onChange={(e) =>
                            updateVisit(v.id, { dateString: e.target.value })
                          }
                          // Chrome only opens the date picker when you
                          // click the tiny calendar glyph on the right
                          // edge of the input — not the input itself.
                          // showPicker() makes the whole field clickable.
                          // Wrapped in try/catch because unsupported
                          // browsers throw rather than no-op.
                          onClick={(e) => {
                            try {
                              e.currentTarget.showPicker?.();
                            } catch {
                              /* older browser — fall back to native behavior */
                            }
                          }}
                          min={todayDateString()}
                          disabled={submitting}
                          className={clsx(
                            "block w-full rounded-lg border bg-brand-900/60 pl-9 pr-3 py-2",
                            "text-sm text-silver-200 cursor-pointer",
                            "border-silver-900/80 hover:border-silver-800",
                            "focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
                            "transition-colors duration-150 [color-scheme:dark]",
                            "disabled:opacity-60 disabled:cursor-not-allowed"
                          )}
                        />
                      </div>
                    </div>

                    {/* Remove */}
                    <button
                      type="button"
                      onClick={() => removeVisit(v.id)}
                      disabled={submitting || visits.length === 1}
                      title={visits.length === 1 ? "At least one row" : "Remove"}
                      className={clsx(
                        "shrink-0 p-2 mt-0.5 rounded-md transition-colors",
                        "text-silver-600 hover:text-red-400 hover:bg-red-500/10",
                        "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-silver-600"
                      )}
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>

                  {isDup && (
                    <div className="mt-2 ml-7 flex items-start gap-1.5 text-[11px] text-red-400">
                      <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" strokeWidth={2} />
                      <span>Duplicate of another row in this batch.</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        )}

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
                Assigning...
              </span>
            ) : mode === "territory" ? (
              selectedTerritory
                ? `Assign ${selectedTerritory.store_count} store${selectedTerritory.store_count === 1 ? "" : "s"}`
                : "Assign territory"
            ) : completeVisits.length > 1 ? (
              `Assign ${completeVisits.length} visits`
            ) : (
              "Assign visit"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}

let _rowSeq = 0;
function blankVisit() {
  _rowSeq += 1;
  return { id: `row-${_rowSeq}`, customerId: "", dateString: "" };
}
