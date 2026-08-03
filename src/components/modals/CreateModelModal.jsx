import { useEffect, useState } from "react";
import { Box, Tag } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";
import SearchableSelect from "../SearchableSelect";

/**
 * Create / Edit model modal. When `model` is supplied the form pre-fills
 * and the title flips to "Edit Model". `onSubmit({ name, brandId })`
 * should return a Promise — the modal drives its loading state from it.
 *
 * `brands` is the list shown in the dropdown — array of { id, name }.
 *
 * On edit, we pre-select the brand by *name* lookup against the brands
 * list, since the model GET response only carries `brand_name`. If that
 * lookup misses (renamed brand, etc.), the field is left empty so the
 * user has to consciously re-pick.
 */
export default function CreateModelModal({
  open,
  onClose,
  onSubmit,
  model = null,
  brands = [],
}) {
  const isEdit = Boolean(model);

  const [name, setName] = useState("");
  const [brandId, setBrandId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(model?.model_name ?? "");
    // Pre-select brand by name match — see jsdoc above.
    const match = model?.brand_name
      ? brands.find(
          (b) => b.name.toLowerCase() === String(model.brand_name).toLowerCase()
        )
      : null;
    setBrandId(match?.id ?? "");
    setError("");
    setSubmitting(false);
  }, [open, model, brands]);

  const trimmedName = name.trim();
  const canSubmit = trimmedName.length > 0 && brandId.length > 0 && !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      await onSubmit?.({ name: trimmedName, brandId });
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Something went wrong. Please try again.";
      setError(msg);
      setSubmitting(false);
    }
  };

  const brandOptions = brands.map((b) => ({ value: b.id, label: b.name }));

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title={isEdit ? "Edit model" : "Create model"}
      description={
        isEdit
          ? "Update the model name or reassign it to a different brand."
          : "Add a new model under an existing brand."
      }
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Model name */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Model name
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <Box className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
            </div>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Air Max 90"
              disabled={submitting}
              className={clsx(
                "block w-full rounded-lg border bg-brand-900/60 pl-10 pr-4 py-2.5",
                "text-sm text-silver-200 placeholder:text-silver-700",
                "border-silver-900/80 hover:border-silver-800",
                "focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
                "transition-colors duration-150",
                "disabled:opacity-60 disabled:cursor-not-allowed"
              )}
            />
          </div>
        </div>

        {/* Brand */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Brand
          </label>
          <SearchableSelect
            value={brandId}
            onChange={setBrandId}
            options={brandOptions}
            placeholder={
              brands.length === 0 ? "No brands available" : "Select a brand"
            }
            disabled={submitting || brands.length === 0}
            leadingIcon={Tag}
            emptyText="No brands match"
          />
          {brands.length === 0 && (
            <p className="text-[11px] text-silver-700 mt-1">
              Create a brand first before adding models.
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 -mx-5 -mb-5 px-5 py-4 mt-5 border-t border-silver-900/60 bg-brand-900/30 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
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
            {submitting ? (
              <span className="inline-flex items-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {isEdit ? "Saving..." : "Creating..."}
              </span>
            ) : isEdit ? (
              "Save changes"
            ) : (
              "Create model"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
