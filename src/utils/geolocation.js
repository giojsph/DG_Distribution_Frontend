/**
 * Promise wrapper around the browser Geolocation API with a typed
 * rejection reason, so callers (check-in's best-effort capture, evidence
 * upload's required capture) don't each re-implement the callback
 * plumbing and error classification.
 *
 * Rejects with an Error whose `.reason` is one of:
 *   "unsupported" — no geolocation API in this browser
 *   "denied"      — user declined the permission prompt
 *   "unavailable" — device couldn't determine a position
 *   "timeout"     — took too long
 */
export function captureGeolocation({ enableHighAccuracy = false, timeout = 10000, maximumAge = 60000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      const err = new Error("Geolocation is not supported by this browser.");
      err.reason = "unsupported";
      reject(err);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      },
      (geoErr) => {
        const err = new Error(geoErr.message || "Unable to capture location.");
        err.reason =
          geoErr.code === geoErr.PERMISSION_DENIED
            ? "denied"
            : geoErr.code === geoErr.POSITION_UNAVAILABLE
            ? "unavailable"
            : "timeout";
        reject(err);
      },
      { enableHighAccuracy, timeout, maximumAge }
    );
  });
}
