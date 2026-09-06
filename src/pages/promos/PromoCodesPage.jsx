import { useMemo, useState } from "react";
import {
  Plus,
  BadgePercent,
  AlertCircle,
  Percent,
  DollarSign,
  Power,
  PowerOff,
  Search,
} from "lucide-react";
import clsx from "clsx";
import CreatePromoModal from "../../components/modals/CreatePromoModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import Toast from "../../components/Toast";
import usePromos from "../../hooks/usePromos";
import useCreatePromo from "../../hooks/useCreatePromo";
import useTogglePromo from "../../hooks/useTogglePromo";

export default function PromoCodesPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [disableTarget, setDisableTarget] = useState(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  const promosQuery = usePromos();
  const createMutation = useCreatePromo();
  const toggleMutation = useTogglePromo();

  const promos = promosQuery.data?.data ?? [];

  const filteredPromos = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return promos;
    return promos.filter((p) => p.code?.toLowerCase().includes(q));
  }, [promos, search]);

  const showToast = (message, variant = "success") =>
    setToast({ open: true, message, variant });

  // Soft dup guard — codes are unique per code (case-insensitive). Backend
  // should also enforce, but catch the easy case client-side.
  const isDuplicate = (code) =>
    promos.some((p) => p.code?.toLowerCase() === code.toLowerCase());

  // Activate fires immediately — it's non-destructive and reversible at
  // a glance. Disable goes through a confirm step so a stray click can't
  // silently kill a working promo while customers are mid-checkout.
  const handleToggle = async (promo) => {
    if (promo.isActive !== false) {
      setDisableTarget(promo);
      return;
    }
    await runToggle(promo, true);
  };

  const handleConfirmDisable = async () => {
    if (!disableTarget) return;
    const promo = disableTarget;
    setDisableTarget(null);
    await runToggle(promo, false);
  };

  const runToggle = async (promo, enable) => {
    try {
      const res = await toggleMutation.mutateAsync({ id: promo.id, enable });
      showToast(
        res?.message ||
          (enable
            ? `Activated "${promo.code}".`
            : `Disabled "${promo.code}".`)
      );
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        (enable ? "Failed to activate promo." : "Failed to disable promo.");
      showToast(msg, "error");
    }
  };

  const handleCreate = async (payload) => {
    if (isDuplicate(payload.code)) {
      throw new Error(`Promo code "${payload.code}" already exists.`);
    }
    try {
      const res = await createMutation.mutateAsync(payload);
      setModalOpen(false);
      showToast(res?.message || "Promo code created.");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to create promo code.";
      showToast(msg, "error");
      throw err;
    }
  };

  return (
    <div className="px-4 lg:px-6 py-5 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
            Promo Codes
          </h2>
          <p className="text-sm text-silver-600 mt-0.5">
            Manage discount codes, usage limits, and expiry dates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className={clsx(
            "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold",
            "bg-gold-400 text-on-gold hover:bg-gold-300 active:scale-[0.98] transition-all duration-150",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-900"
          )}
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          Create promo
        </button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-silver-900/40 flex-wrap">
          <BadgePercent className="w-4 h-4 text-gold-400" strokeWidth={1.5} />
          <h3 className="text-sm font-medium text-silver-300">All promos</h3>

          {/* Search */}
          <div className="relative ml-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code…"
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
                "text-silver-300 placeholder:text-silver-700 pl-8 pr-3 py-1 w-40",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            />
          </div>

          {!promosQuery.isLoading && !promosQuery.isError && (
            <span className="ml-auto text-[11px] text-silver-600">
              {filteredPromos.length} of {promos.length} total
              {promosQuery.isFetching && (
                <span className="ml-2 text-gold-400/80">Updating…</span>
              )}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
                <th className="px-5 py-2.5 font-semibold">Code</th>
                <th className="px-5 py-2.5 font-semibold">Discount</th>
                <th className="px-5 py-2.5 font-semibold text-right">Usage</th>
                <th className="px-5 py-2.5 font-semibold">Expires</th>
                <th className="px-5 py-2.5 font-semibold">Status</th>
                <th className="px-5 py-2.5 font-semibold text-right w-32">Actions</th>
              </tr>
            </thead>
            <tbody>
              {promosQuery.isLoading ? (
                <SkeletonRows rows={6} />
              ) : promosQuery.isError ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10">
                    <div className="flex items-start gap-2.5 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {promosQuery.error?.response?.data?.message ||
                          promosQuery.error?.message ||
                          "Failed to load promos."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : promos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-silver-600">
                    No promos yet — create your first one.
                  </td>
                </tr>
              ) : filteredPromos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-silver-600">
                    No promos match "{search}".
                  </td>
                </tr>
              ) : (
                filteredPromos.map((p) => (
                  <PromoRow
                    key={p.id}
                    promo={p}
                    onToggle={() => handleToggle(p)}
                    pending={
                      toggleMutation.isPending &&
                      toggleMutation.variables?.id === p.id
                    }
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CreatePromoModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
      />

      <ConfirmDialog
        open={Boolean(disableTarget)}
        onClose={() => setDisableTarget(null)}
        onConfirm={handleConfirmDisable}
        title="Disable promo code?"
        message={
          disableTarget
            ? `"${disableTarget.code}" will stop being redeemable until it's activated again. Existing customers attempting to use it will see it as invalid.`
            : ""
        }
        confirmLabel="Disable promo"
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

/* ── sub-components ─────────────────────────────────── */

function PromoRow({ promo, onToggle, pending }) {
  const used = Number(promo.usedCount ?? 0);
  const max = Number(promo.maxUsage ?? 0);
  const usageRatio = max > 0 ? Math.min(used / max, 1) : 0;
  const isExhausted = max > 0 && used >= max;

  const expiresAt = promo.expiresAt ? new Date(promo.expiresAt) : null;
  const isExpired = expiresAt && expiresAt.getTime() <= Date.now();

  // Status precedence: explicit isActive=false > expired > exhausted > active.
  let status;
  if (promo.isActive === false) status = "inactive";
  else if (isExpired) status = "expired";
  else if (isExhausted) status = "exhausted";
  else status = "active";

  return (
    <tr className="border-t border-silver-900/30 hover:bg-brand-900/20 transition-colors">
      <td className="px-5 py-3">
        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-brand-700 ring-1 ring-silver-800 text-silver-200 text-[12px] font-mono uppercase tracking-wider">
          {promo.code || "—"}
        </span>
      </td>
      <td className="px-5 py-3">
        <DiscountBadge type={promo.discountType} value={promo.discountValue} />
      </td>
      <td className="px-5 py-3">
        <div className="flex flex-col items-end gap-1 min-w-[120px]">
          <span className="text-[12px] text-silver-300 tabular-nums">
            {used}
            <span className="text-silver-600"> / {max || "∞"}</span>
          </span>
          {max > 0 && (
            <div className="w-24 h-1 rounded-full bg-silver-900/60 overflow-hidden">
              <div
                className={clsx(
                  "h-full transition-all",
                  isExhausted ? "bg-red-400" : usageRatio > 0.8 ? "bg-amber-400" : "bg-emerald-400"
                )}
                style={{ width: `${usageRatio * 100}%` }}
              />
            </div>
          )}
        </div>
      </td>
      <td className="px-5 py-3 text-silver-500 text-[13px]">
        {formatDateTime(promo.expiresAt)}
      </td>
      <td className="px-5 py-3">
        <StatusBadge status={status} />
      </td>
      <td className="px-5 py-3">
        <div className="flex items-center justify-end">
          <ToggleButton
            isActive={promo.isActive !== false}
            disabled={pending}
            onClick={onToggle}
            promoCode={promo.code}
          />
        </div>
      </td>
    </tr>
  );
}

function ToggleButton({ isActive, disabled, onClick, promoCode }) {
  const Icon = isActive ? PowerOff : Power;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={isActive ? `Disable ${promoCode}` : `Activate ${promoCode}`}
      title={isActive ? "Disable" : "Activate"}
      className={clsx(
        "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ring-1",
        isActive
          ? "text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 ring-amber-500/20"
          : "text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 ring-emerald-500/20",
        "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
      )}
    >
      <Icon className="w-3 h-3" strokeWidth={2.25} />
      {isActive ? "Disable" : "Activate"}
    </button>
  );
}

function DiscountBadge({ type, value }) {
  const isPercent = type === "PERCENTAGE";
  const Icon = isPercent ? Percent : DollarSign;
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-mono tabular-nums",
        "text-[11px] font-semibold tracking-wider",
        isPercent
          ? "bg-emerald-500/10 text-emerald-400"
          : "bg-gold-400/10 text-gold-400"
      )}
    >
      <Icon className="w-3 h-3" strokeWidth={2} />
      {isPercent ? `${value}%` : Number(value).toFixed(2)}
    </span>
  );
}

function StatusBadge({ status }) {
  const palette = {
    active: { dot: "bg-emerald-400", bg: "bg-emerald-500/10 text-emerald-400", label: "Active" },
    inactive: { dot: "bg-silver-600", bg: "bg-silver-900/60 text-silver-500", label: "Inactive" },
    expired: { dot: "bg-red-400", bg: "bg-red-500/10 text-red-400", label: "Expired" },
    exhausted: { dot: "bg-amber-400", bg: "bg-amber-500/10 text-amber-400", label: "Exhausted" },
  }[status];
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider",
        palette.bg
      )}
    >
      <span className={clsx("w-1.5 h-1.5 rounded-full", palette.dot)} />
      {palette.label}
    </span>
  );
}

function SkeletonRows({ rows = 6 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-t border-silver-900/30">
      <td className="px-5 py-3"><div className="h-4 w-24 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-20 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
      <td className="px-5 py-3"><div className="h-3 w-28 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-14 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
    </tr>
  ));
}

function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
