import { useEffect, useState } from "react";
import { Package, Tag, DollarSign, Layers } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";
import SearchableSelect from "../SearchableSelect";

/**
 * Create / Edit product modal. When `product` is supplied the form
 * pre-fills and the title flips to "Edit product".
 *
 * `models` is the dropdown source: array of { id, label } where label is
 * already formatted (e.g. "MODEL 2.0 — Nike") so the modal stays dumb
 * about how to render a model.
 *
 * On edit, the model is pre-selected by id when the row carries
 * `model_id` (which the GET response does). If the id isn't found in
 * `models` (deleted/filtered model), we leave the field empty so the
 * user has to consciously re-pick.
 *
 * `categories` is the live category list ([{ id, name }]) from
 * GET /api/category. The product stores the category's id — `category`
 * below is that id, not the display name.
 *
 * onSubmit({ productName, price, wholesalePrice, modelId, category }) returns a Promise;
 * the modal drives its loading state from it and re-throws so callers
 * can keep it open on failure.
 */
export default function CreateProductModal({
  open,
  onClose,
  onSubmit,
  product = null,
  models = [],
  categories = [],
}) {
  const isEdit = Boolean(product);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [modelId, setModelId] = useState("");
  const [category, setCategory] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Reset / pre-fill every time the modal re-opens.
  useEffect(() => {
    if (!open) return;
    if (product) {
      setName(product.product_name ?? "");
      setPrice(product.price != null ? String(product.price) : "");
      setWholesalePrice(product.wholesale_price != null ? String(product.wholesale_price) : "");
      // Prefer id match; fall back to empty if the model isn't in the list.
      const hasModel =
        product.model_id && models.some((m) => m.id === product.model_id);
      setModelId(hasModel ? product.model_id : "");
      setCategory(product.category ?? "");
    } else {
      setName("");
      setPrice("");
      setWholesalePrice("");
      setModelId("");
      setCategory("");
    }
    setError("");
    setSubmitting(false);
  }, [open, product, models]);

  const trimmedName = name.trim();
  const priceNum = Number(price);
  const priceValid = price !== "" && Number.isFinite(priceNum) && priceNum >= 0;
  // Price 2 is optional: blank means "no wholesale price".
  const wholesaleNum = Number(wholesalePrice);
  const wholesaleValid =
    wholesalePrice.trim() === "" || (Number.isFinite(wholesaleNum) && wholesaleNum > 0);
  const canSubmit =
    trimmedName.length > 0 &&
    priceValid &&
    wholesaleValid &&
    modelId.length > 0 &&
    category.length > 0 &&
    !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      await onSubmit?.({
        productName: trimmedName,
        // Round to 2dp here so the request body matches what we display.
        // Backend stores as-is; consistency starts at the client.
        price: Math.round(priceNum * 100) / 100,
        wholesalePrice: wholesalePrice.trim() === "" ? null : Math.round(wholesaleNum * 100) / 100,
        modelId,
        category,
      });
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

  const modelOptions = models.map((m) => ({ value: m.id, label: m.label }));
  const categoryOptions = categories.map((c) => ({ value: c.id, label: c.name }));

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title={isEdit ? "Edit product" : "Create product"}
      description={
        isEdit
          ? "Update product details, pricing, model, or category."
          : "Add a new product under an existing model."
      }
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Product name */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Product name
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <Package className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
            </div>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Nike Air Max 90 — Triple Black"
              disabled={submitting}
              className={fieldCls}
            />
          </div>
        </div>

        {/* Price */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Price 1 <span className="text-silver-600 font-normal">· regular</span>
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <DollarSign className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
            </div>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              disabled={submitting}
              className={fieldCls}
            />
          </div>
        </div>

        {/* Price 2 */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Price 2 <span className="text-silver-600 font-normal">· wholesale (optional)</span>
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
              <DollarSign className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
            </div>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={wholesalePrice}
              onChange={(e) => setWholesalePrice(e.target.value)}
              placeholder="Leave blank if none"
              disabled={submitting}
              className={fieldCls}
            />
          </div>
          {!wholesaleValid && (
            <p className="text-[11px] text-red-400 mt-1">Price 2 must be greater than 0, or left blank.</p>
          )}
        </div>

        {/* Model */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Model
          </label>
          <SearchableSelect
            value={modelId}
            onChange={setModelId}
            options={modelOptions}
            placeholder={
              models.length === 0 ? "No models available" : "Select a model"
            }
            disabled={submitting || models.length === 0}
            leadingIcon={Layers}
            emptyText="No models match"
          />
          {models.length === 0 && (
            <p className="text-[11px] text-silver-700 mt-1">
              Create a model first before adding products.
            </p>
          )}
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-silver-300 mb-1.5">
            Category
          </label>
          <SearchableSelect
            value={category}
            onChange={setCategory}
            options={categoryOptions}
            placeholder="Select a category"
            disabled={submitting}
            leadingIcon={Tag}
            emptyText="No categories match"
          />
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
              "Create product"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}

const fieldCls = clsx(
  "block w-full rounded-lg border bg-brand-900/60 pl-10 pr-4 py-2.5",
  "text-sm text-silver-200 placeholder:text-silver-700",
  "border-silver-900/80 hover:border-silver-800",
  "focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
  "transition-colors duration-150",
  "disabled:opacity-60 disabled:cursor-not-allowed"
);
