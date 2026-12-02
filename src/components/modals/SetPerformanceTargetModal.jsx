import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Calendar, Phone, Tag, TrendingUp, BadgePercent } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";
import SearchableSelect from "../SearchableSelect";
import useBrands from "../../hooks/useBrands";
import useSetPerformanceTarget from "../../hooks/useSetPerformanceTarget";
import { todayDateString } from "../../utils/date";

const PERIODS = [
  { value: "DAILY", label: "Daily" },
  { value: "MONTHLY", label: "Monthly" },
];

/**
 * Set (or overwrite, for the same agent + brand + period + date) one
 * agent's performance target: sales amount, number of calls, and number of
 * promo-code sales. These feed the agent's "My Performance" table — daily
 * targets show under "Daily performance", monthly ones under "MTD".
 *
 * Monthly targets are keyed to the first day of the month, so the date
 * field switches to a month picker and sends `YYYY-MM-01`.
 */
export default function SetPerformanceTargetModal({ open, agent, onClose, onSuccess }) {
  const [brandId, setBrandId] = useState("");
  const [period, setPeriod] = useState("MONTHLY");
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [sales, setSales] = useState("");
  const [calls, setCalls] = useState("");
  const [promo, setPromo] = useState("");
  const [error, setError] = useState("");

  const brandsQuery = useBrands();
  const brandOptions = useMemo(() => {
    const data = brandsQuery.data;
    const list = Array.isArray(data) ? data : data?.result ?? data?.data ?? data?.brands ?? [];
    return list.map((b) => ({ value: b.id ?? b._id, label: b.name ?? b.brand_name }));
  }, [brandsQuery.data]);

  const mutation = useSetPerformanceTarget({
    onSuccess: (data) => {
      setError("");
      onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.response?.data?.error;
      setError(msg || "Unable to save the target. Please try again.");
    },
  });

  useEffect(() => {
    if (!open) return;
    const today = todayDateString();
    setBrandId("");
    setPeriod("MONTHLY");
    setDay(today);
    setMonth(today.slice(0, 7));
    setSales("");
    setCalls("");
    setPromo("");
    setError("");
    mutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, agent?.id]);

  const salesNum = Number(sales);
  const salesValid =
    sales !== "" && Number.isFinite(salesNum) && salesNum >= 0 && Math.round(salesNum * 100) === salesNum * 100;
  const callsValid = /^\d+$/.test(calls);
  const promoValid = /^\d+$/.test(promo);
  const dateValid = period === "MONTHLY" ? Boolean(month) : Boolean(day);
  const canSubmit =
    Boolean(agent) &&
    brandId.length > 0 &&
    dateValid &&
    salesValid &&
    callsValid &&
    promoValid &&
    !mutation.isPending;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError("");
    mutation.mutate({
      userId: agent.id ?? agent._id,
      brandId,
      period,
      periodDate: period === "MONTHLY" ? `${month}-01` : day,
      sales: salesNum,
      calls: Number(calls),
      promo: Number(promo),
    });
  };

  return (
    <Modal
      open={open}
      onClose={mutation.isPending ? undefined : onClose}
      title="Set performance target"
      description={
        agent ? `Per-brand sales, calls and promo targets for ${agent.name || agent.email}.` : undefined
      }
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">Brand</label>
          <SearchableSelect
            value={brandId}
            onChange={setBrandId}
            options={brandOptions}
            placeholder={brandsQuery.isLoading ? "Loading brands…" : "Select a brand"}
            disabled={mutation.isPending || brandOptions.length === 0}
            leadingIcon={Tag}
            emptyText="No brands match"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-silver-300 mb-1.5">Period</label>
            <div
              role="radiogroup"
              className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-silver-900/80 bg-brand-900/60"
            >
              {PERIODS.map((p) => {
                const selected = period === p.value;
                return (
                  <button
                    key={p.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setPeriod(p.value)}
                    disabled={mutation.isPending}
                    className={clsx(
                      "inline-flex items-center justify-center px-3 py-2 rounded-md text-sm font-medium transition-all duration-150",
                      selected
                        ? "bg-gold-400 text-on-gold shadow-sm"
                        : "text-silver-400 hover:text-silver-200 hover:bg-silver-900/40",
                      "disabled:opacity-60 disabled:cursor-not-allowed"
                    )}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-silver-300 mb-1.5">
              {period === "MONTHLY" ? "Month" : "Date"}
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
              {period === "MONTHLY" ? (
                <input
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  disabled={mutation.isPending}
                  className={fieldCls}
                />
              ) : (
                <input
                  type="date"
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  disabled={mutation.isPending}
                  className={fieldCls}
                />
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <NumberField
            label="Sales target (₱)"
            icon={TrendingUp}
            value={sales}
            onChange={setSales}
            placeholder="100000"
            step="0.01"
            invalid={sales !== "" && !salesValid}
            disabled={mutation.isPending}
          />
          <NumberField
            label="Calls"
            icon={Phone}
            value={calls}
            onChange={setCalls}
            placeholder="80"
            step="1"
            invalid={calls !== "" && !callsValid}
            disabled={mutation.isPending}
          />
          <NumberField
            label="Promo sales"
            icon={BadgePercent}
            value={promo}
            onChange={setPromo}
            placeholder="10"
            step="1"
            invalid={promo !== "" && !promoValid}
            disabled={mutation.isPending}
          />
        </div>
        <p className="text-[11px] text-silver-700 -mt-1">
          A "call" is a completed store visit; "promo" counts sales that used a promo code. Saving again
          for the same brand, period and date replaces the earlier target.
        </p>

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
            {mutation.isPending ? "Saving..." : "Save target"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function NumberField({ label, icon: Icon, value, onChange, placeholder, step, invalid, disabled }) {
  return (
    <div>
      <label className="block text-sm font-medium text-silver-300 mb-1.5">{label}</label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={clsx(fieldCls, invalid && "border-red-500/50")}
        />
      </div>
    </div>
  );
}

const fieldCls = clsx(
  "block w-full rounded-lg border bg-brand-900/60 pl-9 pr-3 py-2.5",
  "text-sm text-silver-200 placeholder:text-silver-700",
  "border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
  "transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed [color-scheme:dark]"
);
