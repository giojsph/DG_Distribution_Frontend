import { useMemo, useState } from "react";
import { AlertCircle, MapPinned, Navigation, Calendar, X, ImageOff } from "lucide-react";
import clsx from "clsx";
import useAgentActivities from "../../hooks/useAgentActivities";
import useUsers from "../../hooks/useUsers";
import SearchableSelect from "../../components/SearchableSelect";
import ViewRouteModal from "../../components/modals/ViewRouteModal";
import { getEvidenceImageUrl } from "../../services/delivery";
import { toMidnightUtcISOString } from "../../utils/date";

/**
 * Admin view of what agents actually did on their routes: check-in/out,
 * transactions recorded, and captured GPS points. No map library is
 * installed (CLAUDE.md: don't add a UI dependency without discussion),
 * so locations link out to Google Maps instead of an embedded map.
 */
export default function AgentActivityPage() {
  const [agentFilter, setAgentFilter] = useState("");
  const [dateString, setDateString] = useState("");
  const [routeTarget, setRouteTarget] = useState(null);

  const activitiesQuery = useAgentActivities({
    userId: agentFilter || undefined,
    visitDate: dateString ? toMidnightUtcISOString(dateString) : undefined,
  });
  const usersQuery = useUsers(1, 200);

  const activities = activitiesQuery.data?.data ?? [];

  const agentOptions = useMemo(() => {
    const list = usersQuery.data?.users ?? usersQuery.data?.data ?? usersQuery.data?.items ?? [];
    return list
      .filter((u) => String(u.role || "").toUpperCase() === "USER")
      .map((u) => ({ value: u.id, label: u.name || u.email || "—" }));
  }, [usersQuery.data]);

  return (
    <div className="px-4 lg:px-6 py-5 space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
          Agent Activity
        </h2>
        <p className="text-sm text-silver-600 mt-0.5">
          Check-ins, transactions, and captured locations per route stop.
        </p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="w-56">
          <SearchableSelect
            value={agentFilter}
            onChange={setAgentFilter}
            options={agentOptions}
            placeholder="All agents"
            emptyText="No agents match"
          />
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
                /* older browser */
              }
            }}
            className="rounded-lg border bg-brand-900/60 pl-8 pr-3 py-2 text-sm text-silver-200 cursor-pointer border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30 transition-colors duration-150 [color-scheme:dark]"
          />
        </div>
        {(agentFilter || dateString) && (
          <button
            type="button"
            onClick={() => {
              setAgentFilter("");
              setDateString("");
            }}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-silver-600 hover:text-silver-300 rounded-md transition-colors"
          >
            <X className="w-3 h-3" strokeWidth={2} />
            Clear filters
          </button>
        )}
        {!activitiesQuery.isLoading && !activitiesQuery.isError && (
          <span className="ml-auto text-[11px] text-silver-600">{activities.length} stops</span>
        )}
      </div>

      <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
                <th className="px-5 py-2.5 font-semibold">Agent</th>
                <th className="px-5 py-2.5 font-semibold">Store</th>
                <th className="px-5 py-2.5 font-semibold">Visit date</th>
                <th className="px-5 py-2.5 font-semibold">Status</th>
                <th className="px-5 py-2.5 font-semibold text-right">Transactions</th>
                <th className="px-5 py-2.5 font-semibold">Locations</th>
                <th className="px-5 py-2.5 font-semibold">Evidence</th>
              </tr>
            </thead>
            <tbody>
              {activitiesQuery.isLoading ? (
                <SkeletonRows />
              ) : activitiesQuery.isError ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10">
                    <div className="flex items-start gap-2.5 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {activitiesQuery.error?.response?.data?.message ||
                          "Failed to load agent activity."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : activities.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-silver-600">
                    <MapPinned className="w-6 h-6 text-silver-700 mx-auto mb-2" strokeWidth={1.25} />
                    No activity matches these filters.
                  </td>
                </tr>
              ) : (
                activities.map((visit) => (
                  <ActivityRow key={visit.id} visit={visit} onViewRoute={() => setRouteTarget(visit)} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ViewRouteModal
        open={Boolean(routeTarget)}
        visit={routeTarget}
        onClose={() => setRouteTarget(null)}
      />
    </div>
  );
}

function ActivityRow({ visit, onViewRoute }) {
  const status =
    visit.time_in && visit.time_out ? "VISITED" : visit.time_in || visit.time_out ? "ONGOING" : "NOT VISITED";
  const transactions = visit.transaction ?? [];
  const totalSales = transactions
    .filter((t) => t.type === "SALE")
    .reduce((sum, t) => sum + Number(t.total_amount ?? 0), 0);
  const locations = visit.locations ?? [];
  const evidenceImages = (visit.deliveryReports ?? []).flatMap((r) => r.imageEvidence ?? []);

  return (
    <tr className="border-t border-silver-900/30 hover:bg-brand-900/20 transition-colors align-top">
      <td className="px-5 py-3 text-silver-300">{visit.user?.name || visit.user?.email || "—"}</td>
      <td className="px-5 py-3 text-silver-400">{visit.customer?.store_name || "—"}</td>
      <td className="px-5 py-3 text-silver-500 text-[13px]">{formatDate(visit.visit_date)}</td>
      <td className="px-5 py-3">
        <StatusBadge status={status} />
      </td>
      <td className="px-5 py-3 text-right">
        {transactions.length === 0 ? (
          <span className="text-silver-700 text-xs">—</span>
        ) : (
          <span className="text-silver-300 text-[13px] tabular-nums">
            {transactions.length} (₱{totalSales.toFixed(2)})
          </span>
        )}
      </td>
      <td className="px-5 py-3">
        {locations.length === 0 ? (
          <span className="text-silver-700 text-xs">No GPS captured</span>
        ) : (
          <button
            type="button"
            onClick={onViewRoute}
            className="inline-flex items-center gap-1 text-[13px] text-gold-400 hover:text-gold-300 transition-colors"
          >
            <Navigation className="w-3 h-3" strokeWidth={2} />
            {locations.length} point{locations.length === 1 ? "" : "s"} — view route
          </button>
        )}
      </td>
      <td className="px-5 py-3">
        {evidenceImages.length === 0 ? (
          <span className="inline-flex items-center gap-1 text-silver-700 text-xs">
            <ImageOff className="w-3 h-3" strokeWidth={1.75} />
            No photos
          </span>
        ) : (
          <div className="flex items-center gap-1">
            {evidenceImages.slice(0, 3).map((img) => (
              <a
                key={img.id}
                href={getEvidenceImageUrl(img.image_path)}
                target="_blank"
                rel="noreferrer"
                className="block w-9 h-9 rounded-md overflow-hidden ring-1 ring-silver-800 hover:ring-gold-400/60 transition-all shrink-0"
                title="Open full size"
              >
                <img
                  src={getEvidenceImageUrl(img.image_path)}
                  alt="Visit evidence"
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </a>
            ))}
            {evidenceImages.length > 3 && (
              <span className="text-[11px] text-silver-600">+{evidenceImages.length - 3}</span>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}

function StatusBadge({ status }) {
  const palette =
    status === "VISITED"
      ? { dot: "bg-emerald-400", bg: "bg-emerald-500/10 text-emerald-400", label: "Completed" }
      : status === "ONGOING"
      ? { dot: "bg-amber-400", bg: "bg-amber-500/10 text-amber-400", label: "Ongoing" }
      : { dot: "bg-silver-600", bg: "bg-silver-900/60 text-silver-500", label: "Not visited" };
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
      <td className="px-5 py-3"><div className="h-3 w-24 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-32 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-20 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
      <td className="px-5 py-3"><div className="h-3 w-24 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-9 w-9 rounded-md bg-silver-900/50 animate-pulse" /></td>
    </tr>
  ));
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
