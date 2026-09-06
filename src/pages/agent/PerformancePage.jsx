import { AlertCircle, Target, TrendingUp } from "lucide-react";
import clsx from "clsx";
import useMyQuotaProgress from "../../hooks/useMyQuotaProgress";

/**
 * Agent's own quota progress / sales performance. Read-only — targets are
 * set by an admin (Users & Roles -> Set quota). A quota period only shows
 * up here once an admin has created one; there's no "no quota" error
 * state to design around, just an empty list.
 */
export default function PerformancePage() {
  const quotaQuery = useMyQuotaProgress();
  const quotas = quotaQuery.data?.data ?? [];

  return (
    <div className="px-4 py-5 space-y-4 max-w-2xl mx-auto">
      <div>
        <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
          My Performance
        </h2>
        <p className="text-sm text-silver-600 mt-0.5">
          Sales progress against the quotas your admin has set.
        </p>
      </div>

      {quotaQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-silver-900/30 animate-pulse" />
          ))}
        </div>
      ) : quotaQuery.isError ? (
        <div className="rounded-xl border border-red-500/20 bg-red-500/[0.04] p-4 flex items-start gap-2.5 text-sm text-red-400">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
          <span>
            {quotaQuery.error?.response?.data?.message || "Failed to load your quota."}
          </span>
        </div>
      ) : quotas.length === 0 ? (
        <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 p-8 text-center">
          <Target className="w-8 h-8 text-silver-700 mx-auto mb-2" strokeWidth={1.25} />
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
    </div>
  );
}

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

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
