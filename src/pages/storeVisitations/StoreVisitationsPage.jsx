import { useMemo, useState } from "react";
import {
  Plus,
  MapPinned,
  AlertCircle,
  Filter,
  X,
  Search,
  Repeat,
  Trash2,
  Calendar,
} from "lucide-react";
import clsx from "clsx";
import AssignRoutesModal from "../../components/modals/AssignRoutesModal";
import ReassignRouteModal from "../../components/modals/ReassignRouteModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import DateInput from "../../components/DateInput";
import Toast from "../../components/Toast";
import useStoreVisits from "../../hooks/useStoreVisits";
import useCreateStoreVisits from "../../hooks/useCreateStoreVisits";
import useDeleteStoreVisit from "../../hooks/useDeleteStoreVisit";
import useUsers from "../../hooks/useUsers";
import useCustomers from "../../hooks/useCustomers";
import useTerritories from "../../hooks/useTerritories";
import { getDateRangePreset } from "../../utils/date";

// Values must match the backend's GetAssignedResponseDTO.status exactly
// ("NOT VISITED" | "ONGOING" | "VISITED") — labels are just for display.
const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "NOT VISITED", label: "Not visited" },
  { value: "ONGOING", label: "Ongoing" },
  { value: "VISITED", label: "Completed" },
];

const DATE_PRESETS = [
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
];

export default function StoreVisitationsPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  // Visit-date range (inclusive, YYYY-MM-DD) and territory — both are sent
  // to the server, unlike the status/search filters which stay client-side.
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [territoryFilter, setTerritoryFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [reassignTarget, setReassignTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  // An inverted range would 400 on the server — hold off on filtering
  // until the dates are in order and say so inline.
  const rangeInvalid = Boolean(dateFrom && dateTo && dateFrom > dateTo);
  const visitsQuery = useStoreVisits({
    from: rangeInvalid ? "" : dateFrom,
    to: rangeInvalid ? "" : dateTo,
    territory: territoryFilter,
  });
  const territoriesQuery = useTerritories();
  const territories = territoriesQuery.data?.data ?? [];
  // Pull a wide page so the agent dropdown shows everyone — the users
  // endpoint is paginated and the modal needs the full list. 200 is
  // arbitrary but safely covers any reasonable team size; if you ever
  // outgrow it, paginate inside the dropdown.
  const usersQuery = useUsers(1, 200);
  const customersQuery = useCustomers({ status: "active" });
  const createMutation = useCreateStoreVisits();
  const deleteMutation = useDeleteStoreVisit({
    onSuccess: (data) => {
      setDeleteTarget(null);
      showToast(data?.message || "Route cancelled.");
    },
    onError: (err) => {
      showToast(
        err?.response?.data?.message || err?.response?.data?.error || "Failed to cancel route.",
        "error"
      );
    },
  });

  const visits = visitsQuery.data?.data ?? [];

  // Filter agents to USER role only (no admins) — per the spec, only
  // field-agent accounts should be assignable. Role check is
  // case-insensitive in case backend casing drifts.
  const agentOptions = useMemo(() => {
    const list =
      usersQuery.data?.users ??
      usersQuery.data?.data ??
      usersQuery.data?.items ??
      [];
    return list
      .filter((u) => String(u.role || "").toUpperCase() === "USER")
      .map((u) => ({
        id: u.id ?? u._id,
        label: u.name ? `${u.name}${u.email ? ` — ${u.email}` : ""}` : u.email || "—",
      }));
  }, [usersQuery.data]);

  const customerOptions = useMemo(() => {
    const list = customersQuery.data?.data ?? [];
    return list.map((c) => ({
      id: c.id,
      label: c.owner_name
        ? `${c.store_name} — ${c.owner_name}`
        : c.store_name || "—",
    }));
  }, [customersQuery.data]);

  // Client-side filter pass — backend doesn't expose query params on this
  // endpoint today. When it does, lift this into the query string.
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visits.filter((v) => {
      if (statusFilter && v.status !== statusFilter) return false;
      if (!q) return true;
      return (
        v.store_name?.toLowerCase().includes(q) ||
        v.owner_name?.toLowerCase().includes(q)
      );
    });
  }, [visits, search, statusFilter]);

  // At-a-glance status counts for the toolbar.
  const stats = useMemo(() => {
    let notVisited = 0;
    let ongoing = 0;
    let completed = 0;
    for (const v of visits) {
      const s = String(v.status || "").toUpperCase();
      if (s === "ONGOING") ongoing += 1;
      else if (s === "VISITED") completed += 1;
      else notVisited += 1;
    }
    return { notVisited, ongoing, completed };
  }, [visits]);

  const showToast = (message, variant = "success") =>
    setToast({ open: true, message, variant });

  const handleAssign = async (payload) => {
    try {
      const res = await createMutation.mutateAsync(payload);
      setModalOpen(false);
      const count = Array.isArray(res?.data) ? res.data.length : payload.visits?.length ?? 1;
      showToast(
        payload.territory
          ? `Assigned ${count} store${count === 1 ? "" : "s"} in ${payload.territory}.`
          : res?.message || (count > 1 ? `Assigned ${count} visits.` : "Visit assigned.")
      );
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to assign routes.";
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
            Store Visitations
          </h2>
          <p className="text-sm text-silver-600 mt-0.5">
            Assign agents to customer visits and track route progress.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {!visitsQuery.isLoading && !visitsQuery.isError && visits.length > 0 && (
            <>
              <StatChip color="silver" value={stats.notVisited} label="Not visited" />
              <StatChip color="amber" value={stats.ongoing} label="Ongoing" />
              <StatChip color="emerald" value={stats.completed} label="Completed" />
            </>
          )}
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
            Assign routes
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-silver-900/40 flex-wrap">
          <MapPinned className="w-4 h-4 text-gold-400" strokeWidth={1.5} />
          <h3 className="text-sm font-medium text-silver-300">All assigned routes</h3>

          {/* Search */}
          <div className="relative ml-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search store / owner…"
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
                "text-silver-300 placeholder:text-silver-700 pl-8 pr-3 py-1 w-52",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            />
          </div>

          {/* Status filter */}
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-silver-600" strokeWidth={1.5} />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
                "text-silver-300 px-2 py-1 pr-7",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {statusFilter && (
              <button
                type="button"
                onClick={() => setStatusFilter("")}
                className="p-1 text-silver-600 hover:text-silver-300 rounded transition-colors"
                title="Clear filter"
              >
                <X className="w-3 h-3" strokeWidth={2} />
              </button>
            )}
          </div>

          {/* Territory filter */}
          {territories.length > 0 && (
            <select
              value={territoryFilter}
              onChange={(e) => setTerritoryFilter(e.target.value)}
              aria-label="Filter by territory"
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
                "text-silver-300 px-2 py-1 pr-7",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            >
              <option value="">All territories</option>
              {territories.map((t) => (
                <option key={t.territory} value={t.territory}>
                  {t.territory}
                </option>
              ))}
            </select>
          )}

          {!visitsQuery.isLoading && !visitsQuery.isError && (
            <span className="ml-auto text-[11px] text-silver-600">
              {filtered.length} of {visits.length}
              {visitsQuery.isFetching && (
                <span className="ml-2 text-gold-400/80">Updating…</span>
              )}
            </span>
          )}
        </div>

        {/* Visit-date range */}
        <div className="flex items-center gap-2 px-5 py-2.5 border-b border-silver-900/40 flex-wrap">
          <Calendar className="w-3.5 h-3.5 text-silver-600" strokeWidth={1.5} />
          <span className="text-[11px] text-silver-600">Visit date</span>
          <DateInput label="From" value={dateFrom} onChange={setDateFrom} max={dateTo || undefined} />
          <span className="text-silver-700 text-xs">–</span>
          <DateInput label="To" value={dateTo} onChange={setDateTo} min={dateFrom || undefined} />
          <div className="flex items-center gap-1 ml-1">
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => {
                  const range = getDateRangePreset(preset.key);
                  setDateFrom(range.from);
                  setDateTo(range.to);
                }}
                className="px-2 py-1 rounded-md text-[11px] font-medium text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 ring-1 ring-silver-900/80 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
              }}
              className="inline-flex items-center gap-1 px-1.5 py-1 text-[11px] text-silver-500 hover:text-silver-300 rounded transition-colors"
              title="Clear date filter"
            >
              <X className="w-3 h-3" strokeWidth={2} />
              Clear
            </button>
          )}
          {rangeInvalid && (
            <span className="text-[11px] text-red-400">
              “From” must be on or before “To”.
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
                <th className="px-5 py-2.5 font-semibold">Store</th>
                <th className="px-5 py-2.5 font-semibold">Owner</th>
                <th className="px-5 py-2.5 font-semibold">Territory</th>
                <th className="px-5 py-2.5 font-semibold">Visit date</th>
                <th className="px-5 py-2.5 font-semibold">Time in</th>
                <th className="px-5 py-2.5 font-semibold">Time out</th>
                <th className="px-5 py-2.5 font-semibold text-right">Duration</th>
                <th className="px-5 py-2.5 font-semibold">Status</th>
                <th className="px-5 py-2.5 font-semibold text-right w-40">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visitsQuery.isLoading ? (
                <SkeletonRows rows={6} />
              ) : visitsQuery.isError ? (
                <tr>
                  <td colSpan={9} className="px-5 py-10">
                    <div className="flex items-start gap-2.5 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {visitsQuery.error?.response?.data?.message ||
                          visitsQuery.error?.message ||
                          "Failed to load store visits."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-sm text-silver-600">
                    {search || statusFilter || dateFrom || dateTo || territoryFilter
                      ? "No visits match the current filters."
                      : "No assigned routes yet — assign your first one."}
                  </td>
                </tr>
              ) : (
                filtered.map((v) => (
                  <VisitRow
                    key={v.id}
                    visit={v}
                    deletePending={deleteMutation.isPending && deleteMutation.variables === v.id}
                    onReassign={() => setReassignTarget(v)}
                    onDelete={() => setDeleteTarget(v)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AssignRoutesModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleAssign}
        agents={agentOptions}
        customers={customerOptions}
        territories={territories}
      />

      <ReassignRouteModal
        open={Boolean(reassignTarget)}
        visit={reassignTarget}
        agents={agentOptions}
        customers={customerOptions}
        onClose={() => setReassignTarget(null)}
        onSuccess={(data) => {
          setReassignTarget(null);
          showToast(data?.message || "Route reassigned.");
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
        title="Cancel this route?"
        message={
          deleteTarget
            ? `The assigned visit to "${deleteTarget.store_name}" will be removed. This can't be undone.`
            : ""
        }
        confirmLabel="Cancel route"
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

function VisitRow({ visit, deletePending, onReassign, onDelete }) {
  const initial = (visit.store_name || "?").charAt(0).toUpperCase();
  // Reassign/cancel only make sense before the agent has started the
  // visit — the backend rejects both once time_in/time_out is set.
  const canEdit = String(visit.status || "").toUpperCase() === "NOT VISITED";
  return (
    <tr className="border-t border-silver-900/30 hover:bg-brand-900/20 transition-colors">
      <td className="px-5 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-brand-700 ring-1 ring-silver-800 flex items-center justify-center shrink-0">
            <span className="text-[10px] text-silver-400 font-semibold">
              {initial}
            </span>
          </div>
          <span className="text-silver-200 font-medium truncate">
            {visit.store_name || "—"}
          </span>
        </div>
      </td>
      <td className="px-5 py-3 text-silver-400 text-[13px]">
        {visit.owner_name || "—"}
      </td>
      <td className="px-5 py-3 text-silver-400 text-[13px]">
        {visit.territory || <span className="text-silver-700">—</span>}
      </td>
      <td className="px-5 py-3 text-silver-300 text-[13px]">
        {formatDate(visit.visit_date)}
      </td>
      <td className="px-5 py-3 text-silver-500 text-[13px] font-mono">
        {visit.time_in || <span className="text-silver-700">—</span>}
      </td>
      <td className="px-5 py-3 text-silver-500 text-[13px] font-mono">
        {visit.time_out || <span className="text-silver-700">—</span>}
      </td>
      <td className="px-5 py-3 text-right text-silver-400 text-[13px] tabular-nums">
        {visit.stay_duration || <span className="text-silver-700">—</span>}
      </td>
      <td className="px-5 py-3">
        <StatusBadge status={visit.status} />
      </td>
      <td className="px-5 py-3">
        {canEdit ? (
          <div className="flex items-center justify-end gap-1.5">
            <ActionButton onClick={onReassign} aria-label={`Reassign ${visit.store_name}`} title="Reassign">
              <Repeat className="w-3 h-3" strokeWidth={2.5} />
              Reassign
            </ActionButton>
            <ActionButton
              variant="danger"
              onClick={onDelete}
              disabled={deletePending}
              aria-label={`Cancel route to ${visit.store_name}`}
              title="Cancel route"
            >
              <Trash2 className="w-3 h-3" strokeWidth={2.5} />
            </ActionButton>
          </div>
        ) : (
          <span className="block text-right text-[11px] text-silver-700">In progress</span>
        )}
      </td>
    </tr>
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
        "inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider",
        palette.bg
      )}
    >
      <span className={clsx("w-1.5 h-1.5 rounded-full", palette.dot)} />
      {palette.label}
    </span>
  );
}

function StatChip({ color, value, label }) {
  const palette = {
    silver: "bg-silver-900/60 text-silver-400 ring-silver-900",
    amber: "bg-amber-500/10 text-amber-400 ring-amber-500/20",
    emerald: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20",
  }[color];
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-semibold tabular-nums ring-1",
        palette
      )}
    >
      <span>{value}</span>
      <span className="text-silver-500 font-normal">{label}</span>
    </span>
  );
}

function ActionButton({ children, variant, ...rest }) {
  return (
    <button
      type="button"
      {...rest}
      className={clsx(
        "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors",
        variant === "danger"
          ? "text-red-400 hover:text-red-300 hover:bg-red-500/10 ring-1 ring-red-500/20"
          : "text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 ring-1 ring-silver-800",
        "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
      )}
    >
      {children}
    </button>
  );
}

function SkeletonRows({ rows = 6 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-t border-silver-900/30">
      <td className="px-5 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-silver-900/50 animate-pulse" />
          <div className="h-3 w-32 rounded bg-silver-900/50 animate-pulse" />
        </div>
      </td>
      <td className="px-5 py-3"><div className="h-3 w-24 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-20 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-24 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-24 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-12 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
      <td className="px-5 py-3"><div className="h-3 w-20 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-24 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
    </tr>
  ));
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
