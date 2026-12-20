import { useMemo, useState } from "react";
import { AlertCircle, BarChart3, Calendar, Target, TrendingUp } from "lucide-react";
import clsx from "clsx";
import DateInput from "../../components/DateInput";
import useMyPerformance from "../../hooks/useMyPerformance";
import useMyQuotaProgress from "../../hooks/useMyQuotaProgress";
import { formatCurrency } from "../../utils/format";

const METRICS = [
  { key: "sales", label: "Sales", money: true },
  { key: "calls", label: "Calls", money: false },
  { key: "promo", label: "Promo", money: false },
];

/**
 * Agent's own performance: for each brand (and an overall Total), the
 * month-to-date and daily target / actual / achievement for sales, calls
 * and promo. Targets are set by an admin; actuals are computed by the
 * backend from the agent's sales and visits. A brand/metric with no
 * target shows "—" for target and achievement. Sales count when an order is
 * delivered, not when it is placed.
 *
 * Below the table, the agent's sales quota periods (set via Users ->
 * Quota) keep their progress bars.
 */
export default function PerformancePage() {
  // "" = let the server pick today (Manila time) — avoids a browser-timezone
  // mismatch deciding which day counts as "today".
  const [date, setDate] = useState("");
  const performanceQuery = useMyPerformance({ date: date || undefined });
  const quotaQuery = useMyQuotaProgress();

  const performance = performanceQuery.data?.data;
  const quotas = quotaQuery.data?.data ?? [];

  const groups = useMemo(() => groupByBrand(performance?.rows ?? []), [performance]);
  const total = useMemo(() => totalOf(groups), [groups]);

  return (
    <div className="px-4 py-5 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-silver-200 tracking-tight">My Performance</h2>
          <p className="text-sm text-silver-600 mt-0.5">
            Month-to-date and daily results against the targets your admin has set. An order counts as your
            sale once an admin marks it Delivered, using the delivery date rather than the route date.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 text-silver-600" strokeWidth={1.5} />
          <DateInput
            label="Performance date"
            value={date || performance?.date || ""}
            onChange={setDate}
            className="py-2 text-sm"
          />
        </div>
      </div>

      {performanceQuery.isLoading ? (
        <div className="h-64 rounded-xl bg-silver-900/30 animate-pulse" />
      ) : performanceQuery.isError ? (
        <div className="rounded-xl border border-red-500/20 bg-red-500/[0.04] p-4 flex items-start gap-2.5 text-sm text-red-400">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
          <span>
            {performanceQuery.error?.response?.data?.message || "Failed to load your performance."}
          </span>
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 p-8 text-center">
          <BarChart3 className="w-8 h-8 text-silver-700 mx-auto mb-2" strokeWidth={1.25} />
          <p className="text-sm text-silver-500">
            No targets or activity yet for {formatMonth(performance?.month)}.
          </p>
          <p className="text-[11px] text-silver-700 mt-0.5">
            Targets are set by your administrator; sales appear once your orders are delivered.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-500 bg-brand-900/30">
                <th rowSpan={2} className="px-4 py-2.5 text-left font-semibold align-bottom">
                  Brands
                </th>
                <th rowSpan={2} className="px-4 py-2.5 text-left font-semibold align-bottom border-l border-silver-900/60">
                  Salesman
                  <span className="block normal-case tracking-normal text-[11px] text-silver-300 font-medium mt-0.5">
                    {performance?.agent?.name || "—"}
                  </span>
                </th>
                <th colSpan={3} className="px-4 py-2 text-center font-semibold border-l border-silver-900/60">
                  MTD
                  <span className="ml-1.5 normal-case tracking-normal text-silver-600 font-normal">
                    {formatMonth(performance?.month)}
                  </span>
                </th>
                <th colSpan={3} className="px-4 py-2 text-center font-semibold border-l border-silver-900/60">
                  Daily performance
                  <span className="ml-1.5 normal-case tracking-normal text-silver-600 font-normal">
                    {formatDay(performance?.date)}
                  </span>
                </th>
              </tr>
              <tr className="text-[10px] uppercase tracking-wider text-silver-600 bg-brand-900/30 border-b border-silver-900/60">
                <SubHead label="TGT" first />
                <SubHead label="ACT" />
                <SubHead label="ACH" />
                <SubHead label="TGT" first />
                <SubHead label="ACT" />
                <SubHead label="ACH" />
              </tr>
            </thead>
            <tbody>
              <BrandGroup name="Total" metrics={total} emphasized />
              {groups.map((g) => (
                <BrandGroup key={g.brandId ?? "unattributed"} name={g.brandName} metrics={g.metrics} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Sales quota — period-based targets set from Users -> Quota */}
      <section className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-silver-300">Sales quota</h3>
          <p className="text-[11px] text-silver-600 mt-0.5">
            Progress against the sales quota periods your admin has set.
          </p>
        </div>
        {quotaQuery.isLoading ? (
          <div className="h-24 rounded-xl bg-silver-900/30 animate-pulse" />
        ) : quotaQuery.isError ? (
          <div className="rounded-xl border border-red-500/20 bg-red-500/[0.04] p-4 flex items-start gap-2.5 text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>{quotaQuery.error?.response?.data?.message || "Failed to load your quota."}</span>
          </div>
        ) : quotas.length === 0 ? (
          <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 p-6 text-center">
            <Target className="w-6 h-6 text-silver-700 mx-auto mb-1.5" strokeWidth={1.25} />
            <p className="text-sm text-silver-500">
              No quota has been set for you yet. Check with your administrator.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {quotas.map((q) => (
              <QuotaCard key={q.id} quota={q} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ── table pieces ───────────────────────────────────── */

function SubHead({ label, first }) {
  return (
    <th
      className={clsx(
        "px-3 py-1.5 text-right font-semibold",
        first && "border-l border-silver-900/60"
      )}
    >
      {label}
    </th>
  );
}

function BrandGroup({ name, metrics, emphasized }) {
  return (
    <>
      {METRICS.map((m, idx) => (
        <tr
          key={m.key}
          className={clsx(
            idx === 0 && "border-t border-silver-900/60",
            emphasized && "bg-gold-400/[0.04]"
          )}
        >
          {idx === 0 && (
            <th
              rowSpan={METRICS.length}
              scope="rowgroup"
              className={clsx(
                "px-4 py-3 text-left align-middle font-semibold uppercase tracking-wide text-[13px]",
                emphasized ? "text-gold-400" : "text-silver-200"
              )}
            >
              {name}
            </th>
          )}
          <td className="px-4 py-2 text-[11px] uppercase tracking-wider text-silver-500 border-l border-silver-900/60">
            {m.label}
          </td>
          <Cells period={metrics[m.key].month_to_date} money={m.money} first />
          <Cells period={metrics[m.key].daily} money={m.money} first />
        </tr>
      ))}
    </>
  );
}

function Cells({ period, money, first }) {
  const fmt = (v) => (v == null ? "—" : money ? formatCurrency(v) : Number(v).toLocaleString());
  const ach = period.achievement_percentage;
  return (
    <>
      <td
        className={clsx(
          "px-3 py-2 text-right tabular-nums text-silver-400",
          first && "border-l border-silver-900/60"
        )}
      >
        {fmt(period.target)}
      </td>
      <td className="px-3 py-2 text-right tabular-nums text-silver-200 font-medium">{fmt(period.actual)}</td>
      <td
        className={clsx(
          "px-3 py-2 text-right tabular-nums font-semibold",
          ach == null
            ? "text-silver-700"
            : ach >= 100
            ? "text-emerald-400"
            : ach >= 50
            ? "text-gold-400"
            : "text-amber-400"
        )}
      >
        {ach == null ? "—" : `${Math.round(ach)}%`}
      </td>
    </>
  );
}

/* ── quota card (unchanged behaviour) ───────────────── */

function QuotaCard({ quota }) {
  const pct = Math.max(0, Number(quota.progress_percentage ?? 0));
  const barPct = Math.min(pct, 100);
  const status = String(quota.status || "").toUpperCase();
  const palette =
    status === "ACHIEVED"
      ? { bar: "bg-emerald-500", badge: "bg-emerald-500/10 text-emerald-400", label: "Achieved" }
      : status === "IN_PROGRESS"
      ? { bar: "bg-gold-400", badge: "bg-gold-400/10 text-gold-400", label: "In progress" }
      : { bar: "bg-silver-600", badge: "bg-silver-900/60 text-silver-500", label: "Not started" };

  return (
    <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-silver-300">
            {formatDate(quota.period_start)} — {formatDate(quota.period_end)}
          </p>
        </div>
        <span
          className={clsx(
            "inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-semibold uppercase tracking-wide shrink-0",
            palette.badge
          )}
        >
          <TrendingUp className="w-3 h-3" strokeWidth={2} />
          {palette.label}
        </span>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-sm mb-1.5">
          <span className="text-silver-200 font-semibold tabular-nums">
            ₱{Number(quota.sales_amount ?? 0).toFixed(2)}
          </span>
          <span className="text-silver-600 tabular-nums">
            of ₱{Number(quota.target_amount ?? 0).toFixed(2)}
          </span>
        </div>
        <div className="h-2 rounded-full bg-brand-700 overflow-hidden">
          <div
            className={clsx("h-full rounded-full transition-all", palette.bar)}
            style={{ width: `${barPct}%` }}
          />
        </div>
        <p className="text-[11px] text-silver-600 mt-1 text-right">{pct}%</p>
      </div>
    </div>
  );
}

/* ── data shaping ───────────────────────────────────── */

const emptyPeriod = () => ({ target: null, actual: 0, achievement_percentage: null });

/** Flat `brand × metric` rows -> `[{ brandId, brandName, metrics: { sales, calls, promo } }]`. */
function groupByBrand(rows) {
  const byBrand = new Map();
  for (const row of rows) {
    let group = byBrand.get(row.brand_id);
    if (!group) {
      group = {
        brandId: row.brand_id,
        brandName: row.brand_name,
        metrics: Object.fromEntries(
          METRICS.map((m) => [m.key, { month_to_date: emptyPeriod(), daily: emptyPeriod() }])
        ),
      };
      byBrand.set(row.brand_id, group);
    }
    group.metrics[row.metric] = { month_to_date: row.month_to_date, daily: row.daily };
  }
  return [...byBrand.values()];
}

/** Sum every brand's target/actual per metric, recomputing achievement from the sums. */
function totalOf(groups) {
  const sumPeriod = (pick) => {
    let target = null;
    let actual = 0;
    for (const g of groups) {
      const p = pick(g);
      if (p.target != null) target = (target ?? 0) + Number(p.target);
      actual += Number(p.actual ?? 0);
    }
    return {
      target,
      actual,
      achievement_percentage: target != null && target > 0 ? (actual * 100) / target : null,
    };
  };
  return Object.fromEntries(
    METRICS.map((m) => [
      m.key,
      {
        month_to_date: sumPeriod((g) => g.metrics[m.key].month_to_date),
        daily: sumPeriod((g) => g.metrics[m.key].daily),
      },
    ])
  );
}

/* ── formatting ─────────────────────────────────────── */

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  // Manila calendar day — quota periods are entered and counted in Manila time.
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Manila",
  });
}

// "2026-12" -> "Dec 2026"; "2026-12-02" -> "Dec 2, 2026". Parsed by hand
// (not `new Date(str)`) so a UTC-parsed date never slips a day locally.
function formatMonth(value) {
  if (!value) return "this month";
  const [y, m] = value.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "short", year: "numeric" });
}

function formatDay(value) {
  if (!value) return "";
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
