import { useMemo, useState } from "react";
import {
  Warehouse,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  Search,
  Plus,
  Minus,
  Pencil,
  Check,
  TriangleAlert,
  Barcode,
  ScanSearch,
  PackageX,
} from "lucide-react";
import clsx from "clsx";
import StockAdjustModal from "../../components/modals/StockAdjustModal";
import BadStockModal from "../../components/modals/BadStockModal";
import EditIdentifiersModal from "../../components/modals/EditIdentifiersModal";
import Toast from "../../components/Toast";
import useProducts from "../../hooks/useProducts";
import useAddStock from "../../hooks/useAddStock";
import useDeductStock from "../../hooks/useDeductStock";
import useAdjustBadStock from "../../hooks/useAdjustBadStock";
import useUpdateReorderLevel from "../../hooks/useUpdateReorderLevel";
import useCategories from "../../hooks/useCategories";
import useLookupInventory from "../../hooks/useLookupInventory";
import useUpdateInventoryIdentifiers from "../../hooks/useUpdateInventoryIdentifiers";

const PAGE_SIZE = 10;

export default function InventoryManagementPage() {
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [adjust, setAdjust] = useState({ open: false, mode: "add", product: null });
  const [codesTarget, setCodesTarget] = useState(null);
  const [badTarget, setBadTarget] = useState(null);
  // Lookup by case code / barcode: which code type, the typed value, and
  // the last result (or "not found" / error message).
  const [lookupType, setLookupType] = useState("barcode");
  const [lookupValue, setLookupValue] = useState("");
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState("");
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  const productsQuery = useProducts({ page, limit: PAGE_SIZE, category });
  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data?.data ?? [];
  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));
  const identifiersMutation = useUpdateInventoryIdentifiers();
  const badStockMutation = useAdjustBadStock();
  const lookupMutation = useLookupInventory({
    onSuccess: (res) => {
      setLookupError("");
      setLookupResult(res?.data ?? null);
    },
    onError: (err) => {
      setLookupResult(null);
      setLookupError(
        err?.response?.status === 404
          ? "No active product has that code."
          : err?.response?.data?.message || err?.response?.data?.error || "Lookup failed."
      );
    },
  });
  const addMutation = useAddStock();
  const deductMutation = useDeductStock();
  const reorderLevelMutation = useUpdateReorderLevel({
    onSuccess: () => showToast("Reorder level updated."),
    onError: (err) =>
      showToast(
        err?.response?.data?.message || err?.response?.data?.error || "Failed to update reorder level.",
        "error"
      ),
  });

  const rawProducts = productsQuery.data?.data ?? [];
  const meta = productsQuery.data?.meta ?? {};
  const currentPage = Number(meta.page) || page;
  const totalPages = Number(meta.totalPage) || 1;
  const total = Number(meta.total) || 0;
  const hasPrev = meta.hasPrevPage ?? currentPage > 1;
  const hasNext = meta.hasNextPage ?? currentPage < totalPages;

  // Search is client-side over the current page only — the products
  // endpoint doesn't expose a name filter today. When it does, lift this
  // into the query params and drop the local filter.
  const products = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rawProducts;
    return rawProducts.filter(
      (p) =>
        p.product_name?.toLowerCase().includes(q) ||
        p.model_name?.toLowerCase().includes(q)
    );
  }, [rawProducts, search]);

  // Quick stock-health summary for the toolbar — informational, not a KPI
  // card row (per CLAUDE.md, dashboards are role-based, not pages).
  const stats = useMemo(() => {
    let inStock = 0;
    let low = 0;
    let out = 0;
    for (const p of rawProducts) {
      const s = Number(p.stock ?? 0);
      const r = p.reorder_level;
      if (s <= 0) out += 1;
      else if (r != null && s <= Number(r)) low += 1;
      else inStock += 1;
    }
    return { inStock, low, out };
  }, [rawProducts]);

  const showToast = (message, variant = "success") =>
    setToast({ open: true, message, variant });

  const openAdjust = (mode, product) => setAdjust({ open: true, mode, product });
  const closeAdjust = () => setAdjust((s) => ({ ...s, open: false }));

  const BAD_STOCK_DONE = {
    MARK_BAD: "marked as bad",
    RESTORE: "restored to good stock",
    WRITE_OFF: "written off",
  };
  const handleBadStock = async ({ action, quantity }) => {
    const { id, product_name } = badTarget;
    try {
      await badStockMutation.mutateAsync({ productId: id, action, quantity });
      setBadTarget(null);
      showToast(`${quantity} × ${product_name} ${BAD_STOCK_DONE[action]}.`);
    } catch (err) {
      showToast(err?.response?.data?.message || "Failed to update bad stock.", "error");
      throw err;
    }
  };

  const handleAdjust = async ({ quantity }) => {
    if (!adjust.product) return;
    const { id, product_name } = adjust.product;
    const isAdd = adjust.mode === "add";
    try {
      const res = isAdd
        ? await addMutation.mutateAsync({ productId: id, quantity })
        : await deductMutation.mutateAsync({ productId: id, quantity });
      closeAdjust();
      showToast(
        res?.message ||
          (isAdd
            ? `Added ${quantity} to "${product_name}".`
            : `Deducted ${quantity} from "${product_name}".`)
      );
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        (isAdd ? "Failed to add stock." : "Failed to deduct stock.");
      showToast(msg, "error");
      throw err;
    }
  };

  const handleLookup = (e) => {
    e.preventDefault();
    const value = lookupValue.trim();
    if (!value) return;
    setLookupResult(null);
    setLookupError("");
    lookupMutation.mutate(lookupType === "barcode" ? { barcode: value } : { caseCode: value });
  };

  const clearLookup = () => {
    setLookupValue("");
    setLookupResult(null);
    setLookupError("");
  };

  const handleSaveCodes = async ({ caseCode, barcode }) => {
    if (!codesTarget) return;
    try {
      await identifiersMutation.mutateAsync({
        productId: codesTarget.id,
        caseCode,
        barcode,
      });
      // A displayed lookup hit may now be stale — drop it rather than show
      // the old codes.
      if (lookupResult?.product_id === codesTarget.id) clearLookup();
      setCodesTarget(null);
      showToast(`Updated codes for "${codesTarget.product_name}".`);
    } catch (err) {
      showToast(
        err?.response?.data?.message || err?.response?.data?.error || "Failed to update codes.",
        "error"
      );
      throw err;
    }
  };

  const onCategoryChange = (next) => {
    setCategory(next);
    setPage(1);
  };

  return (
    <div className="px-4 lg:px-6 py-5 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
            Inventory Management
          </h2>
          <p className="text-sm text-silver-600 mt-0.5">
            Track current stock, record stock-in / stock-out adjustments, and manage case codes and barcodes.
          </p>
        </div>

        {/* Stock health chips — visible at a glance */}
        {!productsQuery.isLoading && !productsQuery.isError && rawProducts.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <StatChip color="emerald" label="In stock" value={stats.inStock} />
            <StatChip color="amber" label="Low" value={stats.low} icon={TriangleAlert} />
            <StatChip color="red" label="Out" value={stats.out} />
          </div>
        )}
      </div>

      {/* Table card */}
      <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-silver-900/40 flex-wrap">
          <Warehouse className="w-4 h-4 text-gold-400" strokeWidth={1.5} />
          <h3 className="text-sm font-medium text-silver-300">Stock levels</h3>

          {/* Search (client-side, current page) */}
          <div className="relative ml-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search this page…"
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
                "text-silver-300 placeholder:text-silver-700 pl-8 pr-3 py-1 w-44",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            />
          </div>

          {/* Category filter */}
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-silver-600" strokeWidth={1.5} />
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
                "text-silver-300 px-2 py-1 pr-7",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {category && (
              <button
                type="button"
                onClick={() => onCategoryChange("")}
                className="p-1 text-silver-600 hover:text-silver-300 rounded transition-colors"
                title="Clear filter"
              >
                <X className="w-3 h-3" strokeWidth={2} />
              </button>
            )}
          </div>

          {!productsQuery.isLoading && !productsQuery.isError && (
            <span className="ml-auto text-[11px] text-silver-600">
              {total} total
              {productsQuery.isFetching && (
                <span className="ml-2 text-gold-400/80">Updating…</span>
              )}
            </span>
          )}
        </div>

        {/* Lookup by case code / barcode */}
        <div className="px-5 py-2.5 border-b border-silver-900/40 space-y-2">
          <form onSubmit={handleLookup} className="flex items-center gap-2 flex-wrap">
            <ScanSearch className="w-3.5 h-3.5 text-silver-600" strokeWidth={1.5} />
            <span className="text-[11px] text-silver-600">Find by code</span>
            <select
              value={lookupType}
              onChange={(e) => setLookupType(e.target.value)}
              aria-label="Code type"
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
                "text-silver-300 px-2 py-1 pr-7",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            >
              <option value="barcode">Barcode</option>
              <option value="case_code">Case code</option>
            </select>
            <input
              type="text"
              value={lookupValue}
              onChange={(e) => setLookupValue(e.target.value)}
              placeholder={lookupType === "barcode" ? "Scan or type a barcode…" : "Type a case code…"}
              aria-label="Code to look up"
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs font-mono",
                "text-silver-300 placeholder:text-silver-700 placeholder:font-sans px-2.5 py-1 w-56",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            />
            <button
              type="submit"
              disabled={!lookupValue.trim() || lookupMutation.isPending}
              className="px-2.5 py-1 rounded-md text-xs font-semibold bg-gold-400 text-on-gold hover:bg-gold-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {lookupMutation.isPending ? "Finding…" : "Find"}
            </button>
            {(lookupResult || lookupError) && (
              <button
                type="button"
                onClick={clearLookup}
                className="p-1 text-silver-600 hover:text-silver-300 rounded transition-colors"
                title="Clear lookup"
              >
                <X className="w-3 h-3" strokeWidth={2} />
              </button>
            )}
          </form>

          {lookupError && <p className="text-[11px] text-amber-400 pl-5">{lookupError}</p>}
          {lookupResult && (
            <div className="ml-5 flex items-center gap-3 flex-wrap rounded-lg border border-gold-400/30 bg-gold-400/[0.04] px-3 py-2">
              <Barcode className="w-4 h-4 text-gold-400 shrink-0" strokeWidth={1.5} />
              <div className="min-w-0">
                <p className="text-sm font-medium text-silver-200 truncate">
                  {lookupResult.product?.product_name || "Unknown product"}
                </p>
                <p className="text-[11px] text-silver-500 tabular-nums">
                  {Number(lookupResult.quantity ?? 0)} in stock
                  {lookupResult.case_code && <span className="ml-2 font-mono">Case {lookupResult.case_code}</span>}
                  {lookupResult.barcode && <span className="ml-2 font-mono">Barcode {lookupResult.barcode}</span>}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setCodesTarget({
                    id: lookupResult.product_id,
                    product_name: lookupResult.product?.product_name,
                    case_code: lookupResult.case_code,
                    barcode: lookupResult.barcode,
                  })
                }
                className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 ring-1 ring-silver-800 transition-colors"
              >
                <Pencil className="w-3 h-3" strokeWidth={2.5} />
                Edit codes
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
                <th className="px-5 py-2.5 font-semibold">Product</th>
                <th className="px-5 py-2.5 font-semibold">Model</th>
                <th className="px-5 py-2.5 font-semibold">Category</th>
                <th className="px-5 py-2.5 font-semibold">Case code</th>
                <th className="px-5 py-2.5 font-semibold">Barcode</th>
                <th className="px-5 py-2.5 font-semibold text-right">Good stock</th>
                <th className="px-5 py-2.5 font-semibold text-right">Bad stock</th>
                <th className="px-5 py-2.5 font-semibold text-right">Reorder at</th>
                <th className="px-5 py-2.5 font-semibold text-right w-56">Actions</th>
              </tr>
            </thead>
            <tbody>
              {productsQuery.isLoading ? (
                <SkeletonRows rows={PAGE_SIZE} />
              ) : productsQuery.isError ? (
                <tr>
                  <td colSpan={9} className="px-5 py-10">
                    <div className="flex items-start gap-2.5 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {productsQuery.error?.response?.data?.message ||
                          productsQuery.error?.message ||
                          "Failed to load inventory."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-sm text-silver-600">
                    {search
                      ? `No products on this page match “${search}”.`
                      : category
                      ? `No products in “${categoryNameById.get(category) ?? "this category"}”.`
                      : "No products yet — create one in Product Management first."}
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <InventoryRow
                    key={p.id}
                    product={p}
                    pending={isMutatingFor(p.id, addMutation, deductMutation)}
                    reorderPending={
                      reorderLevelMutation.isPending &&
                      reorderLevelMutation.variables?.productId === p.id
                    }
                    onEditCodes={() => setCodesTarget(p)}
                    onBadStock={() => setBadTarget(p)}
                    onAdd={() => openAdjust("add", p)}
                    onDeduct={() => openAdjust("deduct", p)}
                    onSaveReorderLevel={(reorderLevel) =>
                      reorderLevelMutation.mutate({ productId: p.id, reorderLevel })
                    }
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!productsQuery.isLoading && !productsQuery.isError && rawProducts.length > 0 && (
          <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-silver-900/40">
            <div className="text-[11px] text-silver-600">
              Page <span className="text-silver-400">{currentPage}</span> of{" "}
              <span className="text-silver-400">{totalPages}</span>
            </div>
            <div className="flex items-center gap-2">
              <PageButton
                disabled={!hasPrev || productsQuery.isFetching}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2} />
                Previous
              </PageButton>
              <PageButton
                disabled={!hasNext || productsQuery.isFetching}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" strokeWidth={2} />
              </PageButton>
            </div>
          </div>
        )}
      </div>

      {/* Adjust modal */}
      <StockAdjustModal
        open={adjust.open}
        mode={adjust.mode}
        product={adjust.product}
        onClose={closeAdjust}
        onSubmit={handleAdjust}
      />

      <BadStockModal
        key={badTarget?.id ?? "none"}
        open={Boolean(badTarget)}
        product={badTarget}
        onClose={() => setBadTarget(null)}
        onSubmit={handleBadStock}
      />

      <EditIdentifiersModal
        open={Boolean(codesTarget)}
        product={codesTarget}
        onClose={() => setCodesTarget(null)}
        onSubmit={handleSaveCodes}
      />

      {/* Toast */}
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

function InventoryRow({ product, pending, reorderPending, onEditCodes, onBadStock, onAdd, onDeduct, onSaveReorderLevel }) {
  const stock = Number(product.stock ?? 0);
  const reorder = product.reorder_level;
  const isLow = reorder != null && stock <= Number(reorder);
  const isOut = stock <= 0;
  const initial = (product.product_name || "?").charAt(0).toUpperCase();
  const [editingReorder, setEditingReorder] = useState(false);
  const [reorderInput, setReorderInput] = useState(reorder ?? "");

  const startEditReorder = () => {
    setReorderInput(reorder ?? "");
    setEditingReorder(true);
  };

  const saveReorder = () => {
    const value = Number(reorderInput);
    if (!Number.isInteger(value) || value < 0) return;
    onSaveReorderLevel(value);
    setEditingReorder(false);
  };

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
            {product.product_name || "—"}
          </span>
        </div>
      </td>
      <td className="px-5 py-3 text-silver-400 text-[13px]">
        {product.model_name || "—"}
      </td>
      <td className="px-5 py-3">
        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-gold-400/10 text-gold-400 text-[10px] font-semibold uppercase tracking-wider font-mono">
          {product.category_name || product.category || "—"}
        </span>
      </td>
      <td className="px-5 py-3 text-silver-400 text-[12px] font-mono">
        {product.case_code || <span className="text-silver-700 font-sans">—</span>}
      </td>
      <td className="px-5 py-3 text-silver-400 text-[12px] font-mono">
        {product.barcode || <span className="text-silver-700 font-sans">—</span>}
      </td>
      <td className="px-5 py-3 text-right">
        <StockBadge stock={stock} isOut={isOut} isLow={isLow} />
      </td>
      <td className="px-5 py-3 text-right tabular-nums text-[13px]">
        {Number(product.bad_stock ?? 0) > 0 ? (
          <span className="text-amber-400 font-medium">{product.bad_stock}</span>
        ) : (
          <span className="text-silver-700">0</span>
        )}
      </td>
      <td className="px-5 py-3 text-right text-silver-500 text-[13px] tabular-nums">
        {editingReorder ? (
          <div className="flex items-center justify-end gap-1">
            <input
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              autoFocus
              value={reorderInput}
              onChange={(e) => setReorderInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveReorder();
                if (e.key === "Escape") setEditingReorder(false);
              }}
              disabled={reorderPending}
              className="w-16 rounded-md border border-silver-800 bg-brand-900/60 px-1.5 py-0.5 text-right text-xs text-silver-200 focus:outline-none focus:border-gold-500/60"
            />
            <button
              type="button"
              onClick={saveReorder}
              disabled={reorderPending}
              title="Save"
              className="p-1 text-emerald-400 hover:bg-emerald-500/10 rounded transition-colors disabled:opacity-40"
            >
              <Check className="w-3 h-3" strokeWidth={2.5} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={startEditReorder}
            className="inline-flex items-center gap-1 hover:text-silver-300 transition-colors group"
            title="Edit reorder level"
          >
            {reorder != null ? reorder : <span className="text-silver-700">—</span>}
            <Pencil className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 transition-opacity" strokeWidth={2} />
          </button>
        )}
      </td>
      <td className="px-5 py-3">
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={onBadStock}
            title="Good & bad stock"
            aria-label={`Good and bad stock for ${product.product_name}`}
            className="inline-flex items-center justify-center p-1.5 rounded-md text-silver-500 hover:text-amber-400 hover:bg-amber-500/10 ring-1 ring-silver-800 transition-colors"
          >
            <PackageX className="w-3 h-3" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={onEditCodes}
            title="Edit case code & barcode"
            aria-label={`Edit codes for ${product.product_name}`}
            className="inline-flex items-center justify-center p-1.5 rounded-md text-silver-500 hover:text-silver-200 hover:bg-silver-900/50 ring-1 ring-silver-800 transition-colors"
          >
            <Barcode className="w-3 h-3" strokeWidth={2} />
          </button>
          <ActionButton
            variant="add"
            onClick={onAdd}
            disabled={pending}
            aria-label={`Add stock to ${product.product_name}`}
          >
            <Plus className="w-3 h-3" strokeWidth={2.5} />
            Add
          </ActionButton>
          <ActionButton
            variant="deduct"
            onClick={onDeduct}
            disabled={pending || isOut}
            aria-label={`Deduct stock from ${product.product_name}`}
            title={isOut ? "Already at zero" : "Deduct stock"}
          >
            <Minus className="w-3 h-3" strokeWidth={2.5} />
            Deduct
          </ActionButton>
        </div>
      </td>
    </tr>
  );
}

function StockBadge({ stock, isOut, isLow }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider tabular-nums",
        isOut
          ? "bg-red-500/10 text-red-400"
          : isLow
          ? "bg-amber-500/10 text-amber-400"
          : "bg-emerald-500/10 text-emerald-400"
      )}
    >
      <span
        className={clsx(
          "w-1.5 h-1.5 rounded-full",
          isOut ? "bg-red-400" : isLow ? "bg-amber-400" : "bg-emerald-400"
        )}
      />
      {stock}
    </span>
  );
}

function ActionButton({ children, variant, ...rest }) {
  const isAdd = variant === "add";
  return (
    <button
      type="button"
      {...rest}
      className={clsx(
        "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors",
        isAdd
          ? "text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 ring-1 ring-emerald-500/20"
          : "text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 ring-1 ring-amber-500/20",
        "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
      )}
    >
      {children}
    </button>
  );
}

function StatChip({ color, label, value, icon: Icon }) {
  const palette = {
    emerald: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20",
    amber: "bg-amber-500/10 text-amber-400 ring-amber-500/20",
    red: "bg-red-500/10 text-red-400 ring-red-500/20",
  }[color];
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-semibold tabular-nums ring-1",
        palette
      )}
    >
      {Icon && <Icon className="w-3 h-3" strokeWidth={2} />}
      <span>{value}</span>
      <span className="text-silver-500 font-normal">{label}</span>
    </span>
  );
}

function SkeletonRows({ rows = 10 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-t border-silver-900/30">
      <td className="px-5 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-silver-900/50 animate-pulse" />
          <div className="h-3 w-40 rounded bg-silver-900/50 animate-pulse" />
        </div>
      </td>
      <td className="px-5 py-3"><div className="h-3 w-24 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-20 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-20 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-10 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
      <td className="px-5 py-3"><div className="h-3 w-10 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
      <td className="px-5 py-3"><div className="h-3 w-10 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
      <td className="px-5 py-3"><div className="h-3 w-32 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
    </tr>
  ));
}

function PageButton({ children, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium",
        "border border-silver-900/80 text-silver-300",
        "hover:border-silver-800 hover:text-silver-200 hover:bg-silver-900/40 transition-colors",
        "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-silver-300"
      )}
    >
      {children}
    </button>
  );
}

/**
 * Treat a row as "pending" while either mutation is in-flight against
 * its id — keeps the user from double-firing add/deduct on the same row
 * mid-request.
 */
function isMutatingFor(id, addMutation, deductMutation) {
  const m = (mut) =>
    mut.isPending && mut.variables?.productId === id;
  return m(addMutation) || m(deductMutation);
}
