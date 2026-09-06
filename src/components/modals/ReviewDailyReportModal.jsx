import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";
import useReviewDailyReport from "../../hooks/useReviewDailyReport";

const STATUSES = [
  { value: "VERIFIED", label: "Verify" },
  { value: "CORRECTED", label: "Correct" },
];

/**
 * Admin review of one agent's daily report. "Verify" just confirms it as
 * read; "Correct" requires an explanation (admin_remarks) and a corrected
 * summary — the backend rejects a CORRECTED review missing either.
 */
export default function ReviewDailyReportModal({ open, report, onClose, onSuccess }) {
  const [status, setStatus] = useState("VERIFIED");
  const [adminRemarks, setAdminRemarks] = useState("");
  const [correctedSummary, setCorrectedSummary] = useState("");
  const [error, setError] = useState("");

  const mutation = useReviewDailyReport({
    onSuccess: (data) => {
      setError("");
      onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.response?.data?.error;
      setError(msg || "Unable to submit review. Please try again.");
    },
  });

  useEffect(() => {
    if (open && report) {
      setStatus("VERIFIED");
      setAdminRemarks("");
      setCorrectedSummary(report.summary || "");
      setError("");
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, report?.id]);

  const isCorrect = status === "CORRECTED";
  const canSubmit =
    Boolean(report) &&
    !mutation.isPending &&
    (!isCorrect || (adminRemarks.trim() && correctedSummary.trim()));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError("");
    mutation.mutate({
      id: report.id,
      status,
      adminRemarks: adminRemarks.trim() || undefined,
      correctedSummary: isCorrect ? correctedSummary.trim() : undefined,
    });
  };

  return (
    <Modal
      open={open}
      onClose={mutation.isPending ? undefined : onClose}
      title="Review daily report"
      description={report ? `Submitted ${formatDate(report.report_date)} by ${report.user?.name || report.user?.email || "agent"}` : undefined}
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        {report && (
          <div className="rounded-lg border border-silver-900/60 bg-brand-900/30 p-3">
            <p className="text-[11px] text-silver-600 mb-1">Original summary</p>
            <p className="text-sm text-silver-400 whitespace-pre-wrap">{report.summary}</p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">Decision</label>
          <div
            role="radiogroup"
            className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-silver-900/80 bg-brand-900/60"
          >
            {STATUSES.map((s) => {
              const selected = status === s.value;
              return (
                <button
                  key={s.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setStatus(s.value)}
                  disabled={mutation.isPending}
                  className={clsx(
                    "inline-flex items-center justify-center px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-150",
                    selected
                      ? "bg-gold-400 text-on-gold shadow-sm"
                      : "text-silver-400 hover:text-silver-200 hover:bg-silver-900/40",
                    "disabled:opacity-60 disabled:cursor-not-allowed"
                  )}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Remarks {isCorrect ? "" : <span className="text-silver-700 font-normal">(optional)</span>}
          </label>
          <textarea
            value={adminRemarks}
            onChange={(e) => setAdminRemarks(e.target.value)}
            rows={3}
            placeholder={isCorrect ? "Explain what needed correcting..." : "Any note for the agent..."}
            disabled={mutation.isPending}
            className={fieldCls}
          />
        </div>

        {isCorrect && (
          <div>
            <label className="block text-sm font-medium text-silver-300 mb-1.5">
              Corrected summary
            </label>
            <textarea
              value={correctedSummary}
              onChange={(e) => setCorrectedSummary(e.target.value)}
              rows={4}
              disabled={mutation.isPending}
              className={fieldCls}
            />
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
            {mutation.isPending ? "Saving..." : isCorrect ? "Save correction" : "Mark verified"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

const fieldCls = clsx(
  "block w-full rounded-lg border bg-brand-900/60 px-3.5 py-2.5 resize-none",
  "text-sm text-silver-200 placeholder:text-silver-700",
  "border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
  "transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
);

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
