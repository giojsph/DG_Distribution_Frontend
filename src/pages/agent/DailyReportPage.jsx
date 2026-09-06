import { useState } from "react";
import { AlertCircle, CheckCircle2, ClipboardList } from "lucide-react";
import clsx from "clsx";
import useMyDailyReports from "../../hooks/useMyDailyReports";
import useSubmitDailyReport from "../../hooks/useSubmitDailyReport";
import Toast from "../../components/Toast";
import { todayDateString, toMidnightUtcISOString, isSameUtcDate } from "../../utils/date";

/**
 * Agent's daily report screen. One submission per calendar day — once
 * today's is in, the form is replaced with a read-only confirmation
 * (there is deliberately no edit endpoint on the backend; reports are
 * locked after submission).
 */
export default function DailyReportPage() {
  const [summary, setSummary] = useState("");
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  const reportsQuery = useMyDailyReports();
  const submitMutation = useSubmitDailyReport({
    onSuccess: () => {
      setSummary("");
      setToast({ open: true, variant: "success", message: "Daily report submitted." });
    },
    onError: (err) => {
      setToast({
        open: true,
        variant: "error",
        message:
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to submit report.",
      });
    },
  });

  const reports = reportsQuery.data?.data ?? [];
  const today = todayDateString();
  const todaysReport = reports.find((r) => isSameUtcDate(r.report_date, today));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!summary.trim() || submitMutation.isPending) return;
    submitMutation.mutate({
      reportDate: toMidnightUtcISOString(today),
      summary: summary.trim(),
    });
  };

  return (
    <div className="px-4 py-5 space-y-5 max-w-2xl mx-auto">
      <div>
        <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
          Daily Report
        </h2>
        <p className="text-sm text-silver-600 mt-0.5">
          Submit a short summary of today's work. You can't edit it after submitting.
        </p>
      </div>

      {todaysReport ? (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" strokeWidth={1.75} />
          <div className="min-w-0">
            <p className="text-sm text-emerald-400 font-medium">
              Already submitted for today
            </p>
            <p className="text-sm text-silver-400 mt-1 whitespace-pre-wrap">
              {todaysReport.summary}
            </p>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-silver-900/60 bg-brand-800/40 p-4 space-y-3"
        >
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            rows={5}
            placeholder="What did you accomplish today?"
            disabled={submitMutation.isPending}
            className={clsx(
              "block w-full rounded-lg border bg-brand-900/60 px-3.5 py-2.5 resize-none",
              "text-sm text-silver-200 placeholder:text-silver-700",
              "border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
              "transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
            )}
          />
          <button
            type="submit"
            disabled={!summary.trim() || submitMutation.isPending}
            className={clsx(
              "w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150",
              "bg-gold-400 text-on-gold hover:bg-gold-300 active:scale-[0.98]",
              "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            )}
          >
            {submitMutation.isPending ? "Submitting..." : "Submit report"}
          </button>
        </form>
      )}

      <div>
        <h3 className="text-sm font-medium text-silver-300 mb-2">Past reports</h3>
        {reportsQuery.isLoading ? (
          <div className="space-y-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-16 rounded-lg bg-silver-900/30 animate-pulse" />
            ))}
          </div>
        ) : reportsQuery.isError ? (
          <div className="flex items-start gap-2.5 text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>
              {reportsQuery.error?.response?.data?.message || "Failed to load past reports."}
            </span>
          </div>
        ) : reports.length === 0 ? (
          <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 p-6 text-center">
            <ClipboardList className="w-6 h-6 text-silver-700 mx-auto mb-2" strokeWidth={1.25} />
            <p className="text-sm text-silver-600">No reports submitted yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {reports.map((r) => (
              <ReportCard key={r.id} report={r} />
            ))}
          </div>
        )}
      </div>

      <Toast
        open={toast.open}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
        message={toast.message}
        variant={toast.variant}
      />
    </div>
  );
}

function ReportCard({ report }) {
  return (
    <div className="rounded-lg border border-silver-900/60 bg-brand-800/30 p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-silver-300 font-medium">
          {formatDate(report.report_date)}
        </span>
        <ReportStatusBadge status={report.status} />
      </div>
      <p className="text-sm text-silver-500 mt-1.5 whitespace-pre-wrap">{report.summary}</p>
      {report.status !== "SUBMITTED" && (
        <div className="mt-2.5 pt-2.5 border-t border-silver-900/40 space-y-1 text-xs text-silver-500">
          {report.admin_remarks && (
            <p>
              <span className="text-silver-400 font-medium">Admin note:</span>{" "}
              {report.admin_remarks}
            </p>
          )}
          {report.corrected_summary && (
            <p>
              <span className="text-silver-400 font-medium">Corrected summary:</span>{" "}
              {report.corrected_summary}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function ReportStatusBadge({ status }) {
  const s = String(status || "").toUpperCase();
  const palette =
    s === "VERIFIED"
      ? { dot: "bg-emerald-400", bg: "bg-emerald-500/10 text-emerald-400", label: "Verified" }
      : s === "CORRECTED"
      ? { dot: "bg-amber-400", bg: "bg-amber-500/10 text-amber-400", label: "Corrected" }
      : { dot: "bg-silver-600", bg: "bg-silver-900/60 text-silver-500", label: "Submitted" };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide shrink-0",
        palette.bg
      )}
    >
      <span className={clsx("w-1.5 h-1.5 rounded-full", palette.dot)} />
      {palette.label}
    </span>
  );
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
