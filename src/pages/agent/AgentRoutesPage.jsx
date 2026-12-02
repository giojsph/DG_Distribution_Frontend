import { useMemo, useState } from "react";
import {
  MapPin,
  Clock,
  AlertCircle,
  LogIn,
  LogOut,
  Receipt,
  Calendar,
  CheckCircle2,
  ChevronDown,
  SlidersHorizontal,
  Navigation,
  Camera,
  Package,
  ShoppingCart,
} from "lucide-react";
import clsx from "clsx";
import useAuth from "../../hooks/useAuth";
import useMyStoreVisits from "../../hooks/useMyStoreVisits";
import useMarkTimeIn from "../../hooks/useMarkTimeIn";
import useMarkTimeOut from "../../hooks/useMarkTimeOut";
import useRecordLocation from "../../hooks/useRecordLocation";
import useTransactionsByStoreVisit from "../../hooks/useTransactionsByStoreVisit";
import useProducts from "../../hooks/useProducts";
import RecordTransactionModal from "../../components/modals/RecordTransactionModal";
import AdjustStockModal from "../../components/modals/AdjustStockModal";
import UploadEvidenceModal from "../../components/modals/UploadEvidenceModal";
import StoreInventoryModal from "../../components/modals/StoreInventoryModal";
import StoreOrderModal from "../../components/modals/StoreOrderModal";
import Toast from "../../components/Toast";
import { todayDateString, toMidnightUtcISOString } from "../../utils/date";
import { captureGeolocation } from "../../utils/geolocation";

const WIDE_LIMIT = 1000; // for resolving product names on past transaction line items

/**
 * Agent's "today's routes" home screen — mobile-first per CLAUDE.md (large
 * tap targets, one primary action per card, no dense tables). Each store
 * visit walks through: Check in -> Count store inventory & place the
 * order (suggestions + final quantities) -> (optionally) Record a sale ->
 * Check out. Both time-in/out and transaction recording are enforced
 * server-side to belong to the caller's own visit, so there's no separate
 * ownership check needed here beyond scoping the list query to `user.id`.
 */
export default function AgentRoutesPage() {
  const { user } = useAuth();
  const [dateString, setDateString] = useState(todayDateString());
  const [txnTarget, setTxnTarget] = useState(null);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [evidenceTarget, setEvidenceTarget] = useState(null);
  const [inventoryTarget, setInventoryTarget] = useState(null);
  const [orderTarget, setOrderTarget] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [locationStatus, setLocationStatus] = useState({}); // visitId -> "capturing" | "captured" | "denied" | "failed" | "unsupported"
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  const visitsQuery = useMyStoreVisits(user?.id, toMidnightUtcISOString(dateString));
  const timeInMutation = useMarkTimeIn();
  const timeOutMutation = useMarkTimeOut();
  const recordLocationMutation = useRecordLocation();
  const productsQuery = useProducts({ page: 1, limit: WIDE_LIMIT });

  const productNameById = useMemo(() => {
    const map = new Map();
    for (const p of productsQuery.data?.data ?? []) map.set(p.id, p.product_name);
    return map;
  }, [productsQuery.data]);

  const visits = visitsQuery.data?.data ?? [];

  const showToast = (message, variant = "success") =>
    setToast({ open: true, message, variant });

  // GPS is a courtesy add-on to check-in, not a gate — capture failures
  // (denied permission, unsupported browser, timeout) never block the
  // visit itself, only show a small status indicator on the card.
  const captureLocation = async (visit) => {
    setLocationStatus((s) => ({ ...s, [visit.id]: "capturing" }));
    try {
      const { latitude, longitude } = await captureGeolocation();
      try {
        await recordLocationMutation.mutateAsync({ latitude, longitude, storeVisitId: visit.id });
        setLocationStatus((s) => ({ ...s, [visit.id]: "captured" }));
      } catch {
        setLocationStatus((s) => ({ ...s, [visit.id]: "failed" }));
      }
    } catch (err) {
      setLocationStatus((s) => ({ ...s, [visit.id]: err.reason || "failed" }));
    }
  };

  const runTimeAction = async (mutation, visit, verb) => {
    try {
      await mutation.mutateAsync(visit.id);
      showToast(`${verb} recorded for ${visit.store_name}.`);
      if (verb === "Check-in") captureLocation(visit);
    } catch (err) {
      showToast(
        err?.response?.data?.message || err?.response?.data?.error || `Failed to record ${verb.toLowerCase()}.`,
        "error"
      );
    }
  };

  const isPendingFor = (mutation, id) => mutation.isPending && mutation.variables === id;

  return (
    <div className="px-4 py-5 space-y-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
            My Routes
          </h2>
          <p className="text-sm text-silver-600 mt-0.5">
            {visits.length > 0
              ? `${visits.length} stop${visits.length === 1 ? "" : "s"} assigned`
              : "Your assigned stores for the day"}
          </p>
        </div>
        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
          <input
            type="date"
            value={dateString}
            onChange={(e) => setDateString(e.target.value)}
            onClick={(e) => {
              try {
                e.currentTarget.showPicker?.();
              } catch {
                /* older browser — fall back to native behavior */
              }
            }}
            className={clsx(
              "rounded-lg border bg-brand-900/60 pl-8 pr-3 py-2 text-sm text-silver-200 cursor-pointer",
              "border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
              "transition-colors duration-150 [color-scheme:dark]"
            )}
          />
        </div>
      </div>

      {visitsQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-silver-900/30 animate-pulse" />
          ))}
        </div>
      ) : visitsQuery.isError ? (
        <div className="rounded-xl border border-red-500/20 bg-red-500/[0.04] p-4 flex items-start gap-2.5 text-sm text-red-400">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
          <span>
            {visitsQuery.error?.response?.data?.message ||
              visitsQuery.error?.message ||
              "Failed to load your routes."}
          </span>
        </div>
      ) : visits.length === 0 ? (
        <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 p-8 text-center">
          <MapPin className="w-8 h-8 text-silver-700 mx-auto mb-2" strokeWidth={1.25} />
          <p className="text-sm text-silver-500">No stores assigned for this date.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visits.map((visit) => (
            <VisitCard
              key={visit.id}
              visit={visit}
              timeInPending={isPendingFor(timeInMutation, visit.id)}
              timeOutPending={isPendingFor(timeOutMutation, visit.id)}
              locationStatus={locationStatus[visit.id]}
              expanded={expandedId === visit.id}
              productNameById={productNameById}
              onTimeIn={() => runTimeAction(timeInMutation, visit, "Check-in")}
              onTimeOut={() => runTimeAction(timeOutMutation, visit, "Check-out")}
              onRecordTransaction={() => setTxnTarget(visit)}
              onOrder={() => setOrderTarget(visit)}
              onAdjustStock={() => setAdjustTarget(visit)}
              onUploadEvidence={() => setEvidenceTarget(visit)}
              onViewInventory={() => setInventoryTarget(visit)}
              onToggleExpand={() =>
                setExpandedId((cur) => (cur === visit.id ? null : visit.id))
              }
            />
          ))}
        </div>
      )}

      <RecordTransactionModal
        open={Boolean(txnTarget)}
        visit={txnTarget}
        onClose={() => setTxnTarget(null)}
        onSuccess={(data) => {
          setTxnTarget(null);
          showToast(data?.message || "Transaction recorded.");
        }}
      />

      <StoreOrderModal
        open={Boolean(orderTarget)}
        visit={orderTarget}
        onClose={() => setOrderTarget(null)}
        onSuccess={(data) => {
          setOrderTarget(null);
          showToast(data?.message || "Order submitted.");
        }}
      />

      <AdjustStockModal
        open={Boolean(adjustTarget)}
        visit={adjustTarget}
        onClose={() => setAdjustTarget(null)}
        onSuccess={(data) => {
          setAdjustTarget(null);
          showToast(data?.message || "Stock adjusted.");
        }}
      />

      <UploadEvidenceModal
        open={Boolean(evidenceTarget)}
        visit={evidenceTarget}
        onClose={() => setEvidenceTarget(null)}
        onSuccess={(data) => {
          setEvidenceTarget(null);
          showToast(data?.message || "Evidence uploaded.");
        }}
      />

      <StoreInventoryModal
        open={Boolean(inventoryTarget)}
        visit={inventoryTarget}
        onClose={() => setInventoryTarget(null)}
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

/* ── Sub-components ─────────────────────────────────── */

function VisitCard({
  visit,
  timeInPending,
  timeOutPending,
  locationStatus,
  expanded,
  productNameById,
  onTimeIn,
  onTimeOut,
  onRecordTransaction,
  onOrder,
  onAdjustStock,
  onUploadEvidence,
  onViewInventory,
  onToggleExpand,
}) {
  // Progress flags come straight off the visit list: has the agent counted
  // the store, and is the order already final?
  const orderLabel = visit.order_id
    ? "View order"
    : visit.inventory_counted
    ? "Place order"
    : "Count & order";
  const status = visit.status;
  const hasHistory = status !== "NOT VISITED";

  const transactionsQuery = useTransactionsByStoreVisit(visit.id, { enabled: expanded });
  const transactions = transactionsQuery.data?.data ?? [];

  return (
    <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base font-semibold text-silver-200 truncate">
            {visit.store_name}
          </p>
          <p className="text-sm text-silver-500 truncate">{visit.owner_name || "—"}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onViewInventory}
            title="View store inventory"
            aria-label="View store inventory"
            className="inline-flex items-center justify-center w-8 h-8 rounded-md text-silver-500 hover:text-silver-200 hover:bg-silver-900/50 transition-colors"
          >
            <Package className="w-4 h-4" strokeWidth={1.75} />
          </button>
          <StatusBadge status={status} />
        </div>
      </div>

      {(visit.time_in || visit.time_out) && (
        <div className="mt-2.5 flex items-center gap-3 text-xs text-silver-500 flex-wrap">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3" strokeWidth={1.75} />
            In: {visit.time_in || "—"}
          </span>
          <span>Out: {visit.time_out || "—"}</span>
          {visit.stay_duration && <span className="text-silver-600">({visit.stay_duration})</span>}
          <LocationIndicator status={locationStatus} />
        </div>
      )}

      <div className="mt-3.5 flex items-center gap-2 flex-wrap">
        {status === "NOT VISITED" && (
          <button
            type="button"
            onClick={onTimeIn}
            disabled={timeInPending}
            className={clsx(
              "flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150",
              "bg-gold-400 text-on-gold hover:bg-gold-300 active:scale-[0.98]",
              "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            )}
          >
            <LogIn className="w-4 h-4" strokeWidth={2} />
            {timeInPending ? "Checking in..." : "Check in"}
          </button>
        )}

        {status === "ONGOING" && (
          <>
            <button
              type="button"
              onClick={onOrder}
              className={clsx(
                "flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150",
                "bg-gold-400 text-on-gold hover:bg-gold-300 active:scale-[0.98]"
              )}
            >
              <ShoppingCart className="w-4 h-4" strokeWidth={2} />
              {orderLabel}
            </button>
            <button
              type="button"
              onClick={onRecordTransaction}
              className={clsx(
                "inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors",
                "border border-silver-800 text-silver-300 hover:bg-silver-900/40"
              )}
            >
              <Receipt className="w-4 h-4" strokeWidth={2} />
              Sale
            </button>
            <button
              type="button"
              onClick={onAdjustStock}
              title="Adjust stock"
              aria-label="Adjust stock"
              className={clsx(
                "inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors",
                "border border-silver-800 text-silver-300 hover:bg-silver-900/40"
              )}
            >
              <SlidersHorizontal className="w-4 h-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={onUploadEvidence}
              title="Upload photo"
              aria-label="Upload photo"
              className={clsx(
                "inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors",
                "border border-silver-800 text-silver-300 hover:bg-silver-900/40"
              )}
            >
              <Camera className="w-4 h-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={onTimeOut}
              disabled={timeOutPending}
              className={clsx(
                "inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors",
                "border border-silver-800 text-silver-300 hover:bg-silver-900/40",
                "disabled:opacity-60 disabled:cursor-not-allowed"
              )}
            >
              <LogOut className="w-4 h-4" strokeWidth={2} />
              {timeOutPending ? "..." : "Check out"}
            </button>
          </>
        )}

        {status === "VISITED" && (
          <>
            <div className="flex-1 inline-flex items-center gap-2 text-sm text-emerald-400">
              <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
              Visit complete
            </div>
            {visit.order_id && (
              <button
                type="button"
                onClick={onOrder}
                className={clsx(
                  "inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors",
                  "border border-silver-800 text-silver-300 hover:bg-silver-900/40"
                )}
              >
                <ShoppingCart className="w-4 h-4" strokeWidth={2} />
                View order
              </button>
            )}
            <button
              type="button"
              onClick={onUploadEvidence}
              title="Upload photo"
              aria-label="Upload photo"
              className={clsx(
                "inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors",
                "border border-silver-800 text-silver-300 hover:bg-silver-900/40"
              )}
            >
              <Camera className="w-4 h-4" strokeWidth={2} />
            </button>
          </>
        )}
      </div>

      {hasHistory && (
        <div className="mt-3 pt-3 border-t border-silver-900/40">
          <button
            type="button"
            onClick={onToggleExpand}
            className="flex items-center gap-1.5 text-xs text-silver-500 hover:text-silver-300 transition-colors"
          >
            <ChevronDown
              className={clsx("w-3.5 h-3.5 transition-transform duration-200", expanded && "rotate-180")}
              strokeWidth={2}
            />
            {expanded ? "Hide" : "View"} sales
          </button>

          {expanded && (
            <div className="mt-2.5 space-y-2">
              {transactionsQuery.isLoading ? (
                <div className="h-10 rounded-md bg-silver-900/40 animate-pulse" />
              ) : transactionsQuery.isError ? (
                <p className="text-xs text-red-400">Failed to load transactions.</p>
              ) : transactions.length === 0 ? (
                <p className="text-xs text-silver-600">No sales recorded yet.</p>
              ) : (
                transactions.map((t) => (
                  <TransactionRow key={t.id} transaction={t} productNameById={productNameById} />
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TransactionRow({ transaction, productNameById }) {
  const isSale = transaction.type === "SALE";
  return (
    <div className="rounded-lg border border-silver-900/60 bg-brand-900/30 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span
          className={clsx(
            "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide",
            isSale ? "bg-emerald-500/10 text-emerald-400" : "bg-blue-500/10 text-blue-400"
          )}
        >
          {transaction.type}
        </span>
        <span className="text-xs text-silver-400 tabular-nums">
          ₱{Number(transaction.total_amount ?? 0).toFixed(2)}
        </span>
      </div>
      <ul className="mt-1.5 space-y-0.5">
        {(transaction.items ?? []).map((item) => (
          <li key={item.id} className="text-[11px] text-silver-500 flex items-center justify-between gap-2">
            <span className="truncate">{productNameById.get(item.product_id) || "Unknown product"}</span>
            <span className="tabular-nums shrink-0">×{item.quantity}</span>
          </li>
        ))}
      </ul>
      {transaction.promoCode && (
        <p className="mt-1 text-[10px] text-gold-400">Promo: {transaction.promoCode.code}</p>
      )}
    </div>
  );
}

function LocationIndicator({ status }) {
  if (!status) return null;
  const config = {
    capturing: { label: "Locating...", className: "text-silver-500" },
    captured: { label: "Location captured", className: "text-emerald-400" },
    denied: { label: "Location denied", className: "text-amber-400" },
    unavailable: { label: "Location unavailable", className: "text-amber-400" },
    timeout: { label: "Location timed out", className: "text-amber-400" },
    failed: { label: "Location failed", className: "text-amber-400" },
    unsupported: { label: "Location unsupported", className: "text-silver-600" },
  }[status];
  if (!config) return null;
  return (
    <span className={clsx("inline-flex items-center gap-1", config.className)}>
      <Navigation className="w-3 h-3" strokeWidth={1.75} />
      {config.label}
    </span>
  );
}

function StatusBadge({ status }) {
  const s = String(status || "").toUpperCase();
  const palette =
    s === "VISITED"
      ? { dot: "bg-emerald-400", bg: "bg-emerald-500/10 text-emerald-400", label: "Completed" }
      : s === "ONGOING"
      ? { dot: "bg-amber-400", bg: "bg-amber-500/10 text-amber-400", label: "Ongoing" }
      : { dot: "bg-silver-600", bg: "bg-silver-900/60 text-silver-500", label: "Not visited" };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-semibold uppercase tracking-wide shrink-0",
        palette.bg
      )}
    >
      <span className={clsx("w-1.5 h-1.5 rounded-full", palette.dot)} />
      {palette.label}
    </span>
  );
}
