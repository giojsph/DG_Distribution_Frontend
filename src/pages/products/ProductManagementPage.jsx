import { useMemo, useState } from "react";
import {
  Plus,
  PackageSearch,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  Pencil,
  Trash2,
  ArchiveRestore,
  Trash,
  Search,
} from "lucide-react";
import clsx from "clsx";
import CreateProductModal from "../../components/modals/CreateProductModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import Toast from "../../components/Toast";
import useProducts from "../../hooks/useProducts";
import useCreateProduct from "../../hooks/useCreateProduct";
import useUpdateProduct from "../../hooks/useUpdateProduct";
import useDeleteProduct from "../../hooks/useDeleteProduct";
import useRestoreProduct from "../../hooks/useRestoreProduct";
import useModels from "../../hooks/useModels";
import useCategories from "../../hooks/useCategories";

const PAGE_SIZE = 10;

export default function ProductManagementPage() {
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState(""); // "" = all categories
  const [showDeleted, setShowDeleted] = useState(false);
  const [search, setSearch] = useState("");
  const [formModal, setFormModal] = useState({ open: false, product: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  const productsQuery = useProducts({
    page,
    limit: PAGE_SIZE,
    category,
    status: showDeleted ? "deleted" : "active",
  });
  const modelsQuery = useModels();
  const categoriesQuery = useCategories();
  const categories = categoriesQuery.data?.data ?? [];
  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();
  const restoreMutation = useRestoreProduct({
    onSuccess: (data) => showToast(data?.message || "Product restored."),
    onError: (err) =>
      showToast(
        err?.response?.data?.message || err?.response?.data?.error || "Failed to restore product.",
        "error"
      ),
  });

  const products = productsQuery.data?.data ?? [];
  const meta = productsQuery.data?.meta ?? {};
  const currentPage = Number(meta.page) || page;
  const totalPages = Number(meta.totalPage) || 1;
  const total = Number(meta.total) || 0;
  const hasPrev = meta.hasPrevPage ?? currentPage > 1;
  const hasNext = meta.hasNextPage ?? currentPage < totalPages;

  // Search is client-side over the current page only — the products
  // endpoint doesn't expose a name filter today (see InventoryManagementPage
  // for the same pattern).
  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.product_name?.toLowerCase().includes(q) ||
        p.model_name?.toLowerCase().includes(q)
    );
  }, [products, search]);

  // Models for the create modal — formatted as "MODEL — BRAND" so the
  // dropdown disambiguates same-named models across brands.
  const modelOptions = (modelsQuery.data?.data ?? []).map((m) => ({
    id: m.id,
    label: m.brand_name ? `${m.model_name} — ${m.brand_name}` : m.model_name,
  }));

  const showToast = (message, variant = "success") =>
    setToast({ open: true, message, variant });

  const openCreate = () => setFormModal({ open: true, product: null });
  const openEdit = (product) => setFormModal({ open: true, product });
  const closeForm = () => setFormModal((s) => ({ ...s, open: false }));

  const handleSubmit = async ({ productName, price, wholesalePrice, modelId, category: cat }) => {
    if (formModal.product) {
      try {
        const res = await updateMutation.mutateAsync({
          id: formModal.product.id,
          productName,
          price,
          wholesalePrice,
          modelId,
          category: cat,
        });
        closeForm();
        showToast(res?.message || "Product updated.");
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to update product.";
        showToast(msg, "error");
        throw err;
      }
      return;
    }

    try {
      const res = await createMutation.mutateAsync({
        productName,
        price,
        wholesalePrice,
        modelId,
        category: cat,
      });
      closeForm();
      showToast(res?.message || "Product created successfully.");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to create product.";
      showToast(msg, "error");
      throw err; // surfaces inline in the modal
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      showToast(res?.message || "Product deleted.");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to delete product.";
      showToast(msg, "error");
    }
  };

  const onCategoryChange = (next) => {
    setCategory(next);
    setPage(1); // reset to first page whenever the filter changes
  };

  const toggleShowDeleted = () => {
    setShowDeleted((v) => !v);
    setPage(1);
  };

  return (
    <div className="px-4 lg:px-6 py-5 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
            Product Management
          </h2>
          <p className="text-sm text-silver-600 mt-0.5">
            Manage products linked to models with pricing and category.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className={clsx(
            "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold",
            "bg-gold-400 text-on-gold hover:bg-gold-300 active:scale-[0.98] transition-all duration-150",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-900"
          )}
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          Create product
        </button>
      </div>

      {/* Table card */}
      <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-silver-900/40 flex-wrap">
          <PackageSearch className="w-4 h-4 text-gold-400" strokeWidth={1.5} />
          <h3 className="text-sm font-medium text-silver-300">
            {showDeleted ? "Deleted products" : "All products"}
          </h3>

          {/* Active/deleted toggle */}
          <button
            type="button"
            onClick={toggleShowDeleted}
            className={clsx(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors",
              showDeleted
                ? "bg-gold-400/10 text-gold-400 ring-1 ring-gold-400/30"
                : "text-silver-500 hover:text-silver-300 hover:bg-silver-900/40 ring-1 ring-silver-900/80"
            )}
          >
            <Trash className="w-3 h-3" strokeWidth={2} />
            {showDeleted ? "Viewing deleted" : "Show deleted"}
          </button>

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

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
                <th className="px-5 py-2.5 font-semibold">Product name</th>
                <th className="px-5 py-2.5 font-semibold">Model</th>
                <th className="px-5 py-2.5 font-semibold">Category</th>
                <th className="px-5 py-2.5 font-semibold text-right">Price 1</th>
                <th className="px-5 py-2.5 font-semibold text-right">Price 2</th>
                <th className="px-5 py-2.5 font-semibold text-right">Stock</th>
                <th className="px-5 py-2.5 font-semibold">Created by</th>
                <th className="px-5 py-2.5 font-semibold text-right w-32">Actions</th>
              </tr>
            </thead>
            <tbody>
              {productsQuery.isLoading ? (
                <SkeletonRows rows={PAGE_SIZE} />
              ) : productsQuery.isError ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10">
                    <div className="flex items-start gap-2.5 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {productsQuery.error?.response?.data?.message ||
                          productsQuery.error?.message ||
                          "Failed to load products."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm text-silver-600">
                    {showDeleted
                      ? "No deleted products."
                      : category
                      ? `No products in “${categoryNameById.get(category) ?? "this category"}”.`
                      : "No products yet — create your first one."}
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm text-silver-600">
                    {`No products on this page match “${search}”.`}
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => (
                  <ProductRow
                    key={p.id}
                    product={p}
                    showDeleted={showDeleted}
                    restorePending={restoreMutation.isPending && restoreMutation.variables === p.id}
                    onEdit={() => openEdit(p)}
                    onDelete={() => setDeleteTarget(p)}
                    onRestore={() => restoreMutation.mutate(p.id)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!productsQuery.isLoading && !productsQuery.isError && products.length > 0 && (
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

      {/* Modals */}
      <CreateProductModal
        open={formModal.open}
        product={formModal.product}
        onClose={closeForm}
        onSubmit={handleSubmit}
        models={modelOptions}
        categories={categories}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete product?"
        message={
          deleteTarget
            ? `"${deleteTarget.product_name}" will be removed. This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete product"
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

function ProductRow({ product, showDeleted, restorePending, onEdit, onDelete, onRestore }) {
  const initial = (product.product_name || "?").charAt(0).toUpperCase();
  const stock = Number(product.stock ?? 0);
  const reorder = Number(product.reorder_level ?? 0);
  // Reorder level may be null — treat as no threshold.
  const isLow = product.reorder_level != null && stock <= reorder;
  const isOut = stock <= 0;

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
      <td className="px-5 py-3 text-right text-silver-200 font-medium tabular-nums">
        {formatPrice(product.price)}
      </td>
      <td className="px-5 py-3 text-right text-silver-400 tabular-nums">
        {product.wholesale_price != null ? formatPrice(product.wholesale_price) : <span className="text-silver-700">—</span>}
      </td>
      <td className="px-5 py-3 text-right">
        <StockBadge stock={stock} isOut={isOut} isLow={isLow} />
      </td>
      <td className="px-5 py-3 text-silver-500 text-[13px] uppercase tracking-wider font-mono text-[11px]">
        {product.created_by || "—"}
      </td>
      <td className="px-5 py-3">
        <div className="flex items-center justify-end gap-1">
          {showDeleted ? (
            <button
              type="button"
              onClick={onRestore}
              disabled={restorePending}
              className={clsx(
                "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors",
                "text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 ring-1 ring-emerald-500/20",
                "disabled:opacity-40 disabled:cursor-not-allowed"
              )}
            >
              <ArchiveRestore className="w-3 h-3" strokeWidth={2} />
              {restorePending ? "Restoring..." : "Restore"}
            </button>
          ) : (
            <>
              <IconButton
                onClick={onEdit}
                aria-label={`Edit ${product.product_name}`}
                title="Edit"
              >
                <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
              </IconButton>
              <IconButton
                onClick={onDelete}
                aria-label={`Delete ${product.product_name}`}
                title="Delete"
                variant="danger"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              </IconButton>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

function IconButton({ children, onClick, variant, ...rest }) {
  const isDanger = variant === "danger";
  return (
    <button
      type="button"
      onClick={onClick}
      {...rest}
      className={clsx(
        "p-1.5 rounded-md transition-colors",
        isDanger
          ? "text-silver-500 hover:text-red-400 hover:bg-red-500/10"
          : "text-silver-500 hover:text-silver-200 hover:bg-silver-900/50"
      )}
    >
      {children}
    </button>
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

function SkeletonRows({ rows = 10 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-t border-silver-900/30">
      <td className="px-5 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-silver-900/50 animate-pulse" />
          <div className="h-3 w-40 rounded bg-silver-900/50 animate-pulse" />
        </div>
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-24 rounded bg-silver-900/50 animate-pulse" />
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse" />
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-12 rounded bg-silver-900/50 animate-pulse ml-auto" />
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-12 rounded bg-silver-900/50 animate-pulse ml-auto" />
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-10 rounded bg-silver-900/50 animate-pulse ml-auto" />
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse" />
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse ml-auto" />
      </td>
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

function formatPrice(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
