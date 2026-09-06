import { MapPin, Route } from "lucide-react";
import Modal from "../Modal";

/**
 * Full chronological GPS trail for one store visit — every point the
 * agent's device reported (check-in, evidence uploads, ...), not just the
 * latest. No map library is installed in this app, so each point links
 * out to Google Maps individually, plus one combined link that draws the
 * whole path as a multi-stop route.
 */
export default function ViewRouteModal({ open, visit, onClose }) {
  const locations = visit?.locations ?? [];
  const routeUrl =
    locations.length > 1
      ? `https://www.google.com/maps/dir/${locations
          .map((l) => `${l.latitude},${l.longitude}`)
          .join("/")}`
      : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Agent route"
      description={visit ? `${visit.customer?.store_name || "—"} — ${locations.length} point${locations.length === 1 ? "" : "s"} captured` : undefined}
    >
      <div className="p-5">
        {routeUrl && (
          <a
            href={routeUrl}
            target="_blank"
            rel="noreferrer"
            className="mb-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gold-400 text-on-gold text-sm font-semibold hover:bg-gold-300 transition-colors"
          >
            <Route className="w-4 h-4" strokeWidth={2} />
            Open full route in Google Maps
          </a>
        )}

        {locations.length === 0 ? (
          <p className="text-sm text-silver-600 text-center py-6">No GPS points captured for this visit.</p>
        ) : (
          <ol className="space-y-2 max-h-80 overflow-y-auto">
            {locations.map((loc, i) => (
              <li
                key={loc.id}
                className="flex items-center gap-3 rounded-lg border border-silver-900/60 bg-brand-900/30 px-3.5 py-2.5"
              >
                <div className="w-6 h-6 rounded-full bg-brand-700 ring-1 ring-silver-800 flex items-center justify-center text-[10px] text-silver-400 font-semibold shrink-0">
                  {i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-silver-300 tabular-nums">
                    {formatTime(loc.recordedAt)}
                  </p>
                  <p className="text-[11px] text-silver-600 tabular-nums">
                    {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-gold-400 hover:text-gold-300 transition-colors shrink-0"
                  title="Open this point"
                >
                  <MapPin className="w-3 h-3" strokeWidth={2} />
                </a>
              </li>
            ))}
          </ol>
        )}

        <div className="flex items-center justify-end pt-2 -mx-5 -mb-5 px-5 py-4 mt-5 border-t border-silver-900/60 bg-brand-900/30 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}

function formatTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}
