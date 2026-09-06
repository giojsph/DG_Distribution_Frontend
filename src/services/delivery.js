import api from "../lib/api";

/**
 * Create a delivery/visit evidence report: one photo + GPS reading tied
 * to a store visit. Agent-only, and only for their own visit.
 *
 * Unlike check-in's GPS capture, latitude/longitude are REQUIRED here —
 * the backend's GpsLogs.save() rejects the request without them.
 *
 * Known API gap: the response is just `{ message }` — no delivery id
 * comes back, so there is no reachable way from the agent's own session
 * to later call `POST /:delivery_id/evidence` and add a second photo to
 * *this* report. Uploading again creates an entirely new delivery report
 * instead. Fine for "one photo per proof-of-visit moment"; not fine if a
 * multi-photo-per-report flow is ever wanted — that needs the backend to
 * either return the created id or expose a "my delivery reports for this
 * visit" endpoint.
 *
 * `onUploadProgress` is optional — pass axios's callback shape,
 * `(progressEvent) => void`, to drive a progress bar.
 */
export async function createDeliveryReport({
  storeVisitId,
  remarks,
  latitude,
  longitude,
  file,
  onUploadProgress,
}) {
  const form = new FormData();
  form.append("store_visit_id", storeVisitId);
  form.append("date", new Date().toISOString());
  if (remarks) form.append("remarks", remarks);
  form.append("latitude", latitude);
  form.append("longitude", longitude);
  form.append("evidence", file);

  // The shared axios instance sets a default Content-Type: application/json
  // header (lib/api.js) — that default "wins" over FormData's own
  // multipart boundary unless we explicitly clear it here, which silently
  // breaks multer's parsing (req.file/req.body come back empty, and the
  // controller 400s with "No file uploaded"). Setting it to `undefined`
  // lets axios detect the FormData body and set the correct multipart
  // header (with boundary) itself.
  const { data } = await api.post("/api/delivery/", form, {
    headers: { "Content-Type": undefined },
    onUploadProgress,
  });
  return data;
}

/**
 * Stored image paths already include the multer destination prefix
 * (e.g. "uploads/169...-0.42.jpg"), and the backend serves that folder
 * at the site root (`app.use("/uploads", express.static("uploads"))`)
 * — so the viewable URL is just the API origin plus this path as-is.
 */
export function getEvidenceImageUrl(imagePath) {
  const base = (api.defaults.baseURL || "").replace(/\/+$/, "");
  return `${base}/${String(imagePath || "").replace(/^\/+/, "")}`;
}
