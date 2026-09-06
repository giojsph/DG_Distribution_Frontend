import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, MapPin, RefreshCw } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";
import FileUpload from "../FileUpload";
import useCreateDeliveryReport from "../../hooks/useCreateDeliveryReport";
import { captureGeolocation } from "../../utils/geolocation";

/**
 * Upload a photo as proof of a store visit. Unlike check-in's best-effort
 * GPS tagging, location here is REQUIRED — the backend rejects the report
 * without valid coordinates — so capture starts automatically on open and
 * blocks submission until it succeeds (or the agent retries it).
 */
export default function UploadEvidenceModal({ open, visit, onClose, onSuccess }) {
  const [file, setFile] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [locationStatus, setLocationStatus] = useState("capturing"); // capturing | captured | denied | unavailable | timeout | unsupported
  const [coords, setCoords] = useState(null);
  const [progress, setProgress] = useState(undefined);
  const [error, setError] = useState("");

  const mutation = useCreateDeliveryReport({
    onSuccess: (data) => {
      setError("");
      onSuccess?.(data);
    },
    onError: (err) => {
      const msg = err.response?.data?.message || err.response?.data?.error || err.response?.data?.error;
      setError(msg || "Unable to upload. Please try again.");
    },
  });

  const startCapture = async () => {
    setLocationStatus("capturing");
    setCoords(null);
    try {
      const pos = await captureGeolocation({ enableHighAccuracy: true });
      setCoords(pos);
      setLocationStatus("captured");
    } catch (err) {
      setLocationStatus(err.reason || "unavailable");
    }
  };

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setRemarks("");
    setProgress(undefined);
    setError("");
    mutation.reset();
    startCapture();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, visit?.id]);

  const canSubmit = Boolean(visit) && Boolean(file) && locationStatus === "captured" && !mutation.isPending;

  const submit = () => {
    if (!canSubmit) return;
    setError("");
    setProgress(0);
    mutation.mutate({
      storeVisitId: visit.id,
      remarks: remarks.trim() || undefined,
      latitude: coords.latitude,
      longitude: coords.longitude,
      file,
      onUploadProgress: (evt) => {
        if (evt.total) setProgress(Math.round((evt.loaded / evt.total) * 100));
      },
    });
  };

  return (
    <Modal
      open={open}
      onClose={mutation.isPending ? undefined : onClose}
      title="Upload visit evidence"
      description={visit ? `${visit.store_name} — a photo proving you were here.` : undefined}
    >
      <div className="p-5 space-y-4">
        {error && (
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        <LocationBanner status={locationStatus} coords={coords} onRetry={startCapture} />

        <FileUpload
          value={file}
          onChange={setFile}
          captureMode="environment"
          disabled={mutation.isPending}
          uploading={mutation.isPending}
          progress={progress}
          uploadError={mutation.isError ? "Upload failed." : undefined}
          onRetry={submit}
        />

        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Remarks <span className="text-silver-700 font-normal">(optional)</span>
          </label>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            rows={2}
            placeholder="Any note about this delivery/visit..."
            disabled={mutation.isPending}
            className={clsx(
              "block w-full rounded-lg border bg-brand-900/60 px-3.5 py-2.5 resize-none",
              "text-sm text-silver-200 placeholder:text-silver-700",
              "border-silver-900/80 hover:border-silver-800 focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
              "transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed"
            )}
          />
        </div>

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
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className={clsx(
              "px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150",
              "bg-gold-400 text-on-gold hover:bg-gold-300 active:scale-[0.98]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-800",
              "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            )}
          >
            {mutation.isPending ? "Uploading..." : "Upload"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function LocationBanner({ status, coords, onRetry }) {
  if (status === "capturing") {
    return (
      <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-silver-900/60 bg-brand-900/30 text-sm text-silver-400">
        <RefreshCw className="w-4 h-4 shrink-0 animate-spin" strokeWidth={2} />
        Getting your current location...
      </div>
    );
  }
  if (status === "captured") {
    return (
      <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] text-sm text-emerald-400">
        <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2} />
        <span>
          Location captured
          {coords && (
            <span className="text-silver-500 ml-1.5 tabular-nums">
              ({coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)})
            </span>
          )}
        </span>
      </div>
    );
  }
  const messages = {
    denied: "You denied location access — it's required to upload evidence.",
    unavailable: "Couldn't determine your location.",
    timeout: "Location request timed out.",
    unsupported: "This browser doesn't support location capture.",
  };
  return (
    <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-amber-500/20 bg-amber-500/[0.04] text-sm text-amber-400">
      <MapPin className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2} />
      <div className="flex-1">
        <p>{messages[status] || "Unable to get your location."}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-1.5 text-xs font-semibold text-gold-400 hover:text-gold-300 transition-colors"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
