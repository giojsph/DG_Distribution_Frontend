import { useMemo, useState } from "react";
import { AlertCircle, ClipboardCheck, Filter, X } from "lucide-react";
import clsx from "clsx";
import useAllDailyReports from "../../hooks/useAllDailyReports";
import useUsers from "../../hooks/useUsers";
import SearchableSelect from "../../components/SearchableSelect";
import ReviewDailyReportModal from "../../components/modals/ReviewDailyReportModal";
import Toast from "../../components/Toast";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "VERIFIED", label: "Verified" },
  { value: "CORRECTED", label: "Corrected" },
];

export default function DailyReportsAdminPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [agentFilter, setAgentFilter] = useState("");
  const [reviewTarget, setReviewTarget] = useState(null);
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  const reportsQuery = useAllDailyReports({
    status: statusFilter || undefined,
    userId: agentFilter || undefined,
  });
  // Wide page so the agent filter's dropdown shows everyone, same trade-off
  // StoreVisitationsPage already makes for its agent picker.
  const usersQuery = useUsers(1, 200);

  const reports = reportsQuery.data?.data ?? [];

  const agentOptions = useMemo(() => {
    const list = usersQuery.data?.users ?? usersQuery.data?.data ?? usersQuery.data?.items ?? [];
    return list
      .filter((u) => String(u.role || "").toUpperCase() === "USER")
      .map((u) => ({ value: u.id, label: u.name || u.email || "—" }));
  }, [usersQuery.data]);

  const showToast = (message, variant = "success") =>
    setToast({ open: true, message, variant });

  return (
    <div className="px-4 lg:px-6 py-5 space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
          Daily Reports
        </h2>
        <p className="text-sm text-silver-600 mt-0.5">
          Review, verify, or correct agents' submitted daily reports.
        </p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-silver-600" strokeWidth={1.5} />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-brand-900/60 border border-silver-900/80 rounded-md text-xs text-silver-300 px-2 py-1.5 pr-7 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 transition-colors"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="w-56">
          <SearchableSelect
            value={agentFilter}
            onChange={setAgentFilter}
            options={agentOptions}
            placeholder="All agents"
            emptyText="No agents match"
          />
        </div>
        {(statusFilter || agentFilter) && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter("");
              setAgentFilter("");
            }}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-silver-600 hover:text-silver-300 rounded-md transition-colors"
          >
            <X className="w-3 h-3" strokeWidth={2} />
            Clear filters
          </button>
        )}
        {!reportsQuery.isLoading && !reportsQuery.isError && (
          <span className="ml-auto text-[11px] text-silver-600">{reports.length} total</span>
        )}
      </div>

      {/* List */}
      <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
                <th className="px-5 py-2.5 font-semibold">Date</th>
                <th className="px-5 py-2.5 font-semibold">Agent</th>
                <th className="px-5 py-2.5 font-semibold">Summary</th>
                <th className="px-5 py-2.5 font-semibold">Status</th>
                <th className="px-5 py-2.5 font-semibold text-right w-28">Actions</th>
              </tr>
            </thead>
            <tbody>
              {reportsQuery.isLoading ? (
                <SkeletonRows />
              ) : reportsQuery.isError ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10">
                    <div className="flex items-start gap-2.5 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {reportsQuery.error?.response?.data?.message || "Failed to load daily reports."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-silver-600">
                    <ClipboardCheck className="w-6 h-6 text-silver-700 mx-auto mb-2" strokeWidth={1.25} />
                    No daily reports match these filters.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <ReportRow key={r.id} report={r} onReview={() => setReviewTarget(r)} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ReviewDailyReportModal
        open={Boolean(reviewTarget)}
        report={reviewTarget}
        onClose={() => setReviewTarget(null)}
        onSuccess={(data) => {
          setReviewTarget(null);
          showToast(data?.message || "Report reviewed.");
        }}
      />

      <Toast
        open={toast.open}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
        message={toast.message}
        variant={toast.variant}
      />
    </div>
  );
}

function ReportRow({ report, onReview }) {
  const status = String(report.status || "SUBMITTED").toUpperCase();
  return (
    <tr className="border-t border-silver-900/30 hover:bg-brand-900/20 transition-colors">
      <td className="px-5 py-3 text-silver-300 text-[13px] whitespace-nowrap">
        {formatDate(report.report_date)}
      </td>
      <td className="px-5 py-3 text-silver-400 text-[13px]">
        {report.user?.name || report.user?.email || "—"}
      </td>
      <td className="px-5 py-3 text-silver-400 truncate max-w-xs">{report.summary}</td>
      <td className="px-5 py-3">
        <ReportStatusBadge status={status} />
      </td>
      <td className="px-5 py-3 text-right">
        {status === "SUBMITTED" ? (
          <button
            type="button"
            onClick={onReview}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-gold-400 hover:text-gold-300 hover:bg-gold-400/10 ring-1 ring-gold-400/20 transition-colors"
          >
            Review
          </button>
        ) : (
          <span className="text-[11px] text-silver-700">Reviewed</span>
        )}
      </td>
    </tr>
  );
}

function ReportStatusBadge({ status }) {
  const palette =
    status === "VERIFIED"
      ? { dot: "bg-emerald-400", bg: "bg-emerald-500/10 text-emerald-400", label: "Verified" }
      : status === "CORRECTED"
      ? { dot: "bg-amber-400", bg: "bg-amber-500/10 text-amber-400", label: "Corrected" }
      : { dot: "bg-silver-600", bg: "bg-silver-900/60 text-silver-500", label: "Submitted" };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide",
        palette.bg
      )}
    >
      <span className={clsx("w-1.5 h-1.5 rounded-full", palette.dot)} />
      {palette.label}
    </span>
  );
}

function SkeletonRows() {
  return Array.from({ length: 6 }).map((_, i) => (
    <tr key={i} className="border-t border-silver-900/30">
      <td className="px-5 py-3"><div className="h-3 w-20 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-28 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-56 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-14 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
    </tr>
  ));
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
