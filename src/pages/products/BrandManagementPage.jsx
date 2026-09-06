import { useMemo, useState } from "react";
import { Plus, Tag, Pencil, Trash2, AlertCircle, Search } from "lucide-react";
import clsx from "clsx";
import CreateBrandModal from "../../components/modals/CreateBrandModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import Toast from "../../components/Toast";
import useBrands from "../../hooks/useBrands";
import useCreateBrand from "../../hooks/useCreateBrand";
import useUpdateBrand from "../../hooks/useUpdateBrand";
import useDeleteBrand from "../../hooks/useDeleteBrand";

export default function BrandManagementPage() {
  const { data, isLoading, isError, error, isFetching } = useBrands();
  const createMutation = useCreateBrand();
  const updateMutation = useUpdateBrand();
  const deleteMutation = useDeleteBrand();

  const [formModal, setFormModal] = useState({ open: false, brand: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  // Tolerant response parsing: backend returns `{ result: [...] }`, but
  // handle array-at-root or { data: [...] } too so future shape tweaks
  // don't break the page.
  const rawList = Array.isArray(data)
    ? data
    : data?.result ?? data?.data ?? data?.brands ?? [];
  const brands = rawList.map(normalizeBrand);

  const filteredBrands = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter((b) => b.name.toLowerCase().includes(q));
  }, [brands, search]);

  const openCreate = () => setFormModal({ open: true, brand: null });
  const openEdit = (brand) => setFormModal({ open: true, brand });
  const closeForm = () => setFormModal((s) => ({ ...s, open: false }));

  const showToast = (message, variant = "success") =>
    setToast({ open: true, message, variant });

  // UI-level duplicate guard. Server remains the source of truth — this
  // just avoids a pointless round-trip when the user can see the duplicate
  // right in the table.
  const isDuplicateName = (name, excludeId = null) =>
    brands.some(
      (b) =>
        b.id !== excludeId && b.name.toLowerCase() === name.toLowerCase()
    );

  const handleSubmit = async (name) => {
    if (formModal.brand) {
      // Edit — real API call
      if (isDuplicateName(name, formModal.brand.id)) {
        throw new Error("A brand with this name already exists.");
      }
      try {
        const res = await updateMutation.mutateAsync({
          id: formModal.brand.id,
          name,
        });
        // useUpdateBrand invalidates ['brands'] — list refetches automatically.
        closeForm();
        showToast(res?.message || "Brand updated.");
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to update brand.";
        showToast(msg, "error");
        // Re-throw so the modal surfaces the message inline and stays open.
        throw err;
      }
      return;
    }

    // Create — real API call
    if (isDuplicateName(name)) {
      throw new Error("A brand with this name already exists.");
    }

    try {
      await createMutation.mutateAsync(name);
      // useCreateBrand invalidates ['brands'] on success — the table
      // refetches automatically. No manual cache write needed.
      closeForm();
      showToast("Brand created successfully.");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to create brand.";
      showToast(msg, "error");
      // Re-throw so the modal surfaces the same message inline and stays
      // open for correction.
      throw err;
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await deleteMutation.mutateAsync(deleteTarget.id);
      // useDeleteBrand invalidates ['brands'] — list refetches automatically.
      setDeleteTarget(null);
      showToast(res?.message || "Brand deleted.");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to delete brand.";
      showToast(msg, "error");
      // Re-throw so ConfirmDialog's own try/finally clears its loading
      // state but the dialog stays open for a retry.
      throw err;
    }
  };

  return (
    <div className="px-4 lg:px-6 py-5 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
            Brand Management
          </h2>
          <p className="text-sm text-silver-600 mt-0.5">
            Manage product brands and classifications.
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
          Create brand
        </button>
      </div>

      {/* Table card */}
      <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-silver-900/40 flex-wrap">
          <Tag className="w-4 h-4 text-gold-400" strokeWidth={1.5} />
          <h3 className="text-sm font-medium text-silver-300">All brands</h3>

          {/* Search */}
          <div className="relative ml-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brands…"
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
                "text-silver-300 placeholder:text-silver-700 pl-8 pr-3 py-1 w-44",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            />
          </div>

          {!isLoading && !isError && (
            <span className="ml-auto text-[11px] text-silver-600">
              {filteredBrands.length} of {brands.length} total
              {isFetching && <span className="ml-2 text-gold-400/80">Updating…</span>}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
                <th className="px-5 py-2.5 font-semibold">Brand name</th>
                <th className="px-5 py-2.5 font-semibold">Created</th>
                <th className="px-5 py-2.5 font-semibold text-right w-32">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <SkeletonRows rows={6} />
              ) : isError ? (
                <tr>
                  <td colSpan={3} className="px-5 py-10">
                    <div className="flex items-start gap-2.5 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {error?.response?.data?.message ||
                          error?.message ||
                          "Failed to load brands."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : brands.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-12 text-center text-sm text-silver-600">
                    No brands yet — create your first one.
                  </td>
                </tr>
              ) : filteredBrands.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-12 text-center text-sm text-silver-600">
                    No brands match "{search}".
                  </td>
                </tr>
              ) : (
                filteredBrands.map((brand) => (
                  <tr
                    key={brand.id}
                    className="border-t border-silver-900/30 hover:bg-brand-900/20 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-md bg-brand-700 ring-1 ring-silver-800 flex items-center justify-center shrink-0">
                          <span className="text-[10px] text-silver-400 font-semibold">
                            {brand.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="text-silver-200 font-medium">
                          {brand.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-silver-500 text-[13px]">
                      {formatDate(brand.createdAt)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <IconButton
                          onClick={() => openEdit(brand)}
                          aria-label={`Edit ${brand.name}`}
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </IconButton>
                        <IconButton
                          onClick={() => setDeleteTarget(brand)}
                          aria-label={`Delete ${brand.name}`}
                          title="Delete"
                          variant="danger"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <CreateBrandModal
        open={formModal.open}
        brand={formModal.brand}
        onClose={closeForm}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete brand?"
        message={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed. This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete brand"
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

/* ── helpers ────────────────────────────────────────── */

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

function SkeletonRows({ rows = 6 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-t border-silver-900/30">
      <td className="px-5 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-silver-900/50 animate-pulse" />
          <div className="h-3 w-32 rounded bg-silver-900/50 animate-pulse" />
        </div>
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-24 rounded bg-silver-900/50 animate-pulse" />
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse ml-auto" />
      </td>
    </tr>
  ));
}

/**
 * Normalize one brand row from the API into the shape the table expects.
 * Accepts both the server's `brand_name`/`createdAt` and camelCase fallbacks.
 */
function normalizeBrand(b) {
  if (!b || typeof b !== "object") return { id: "", name: "", createdAt: null };
  return {
    id: b.id ?? b._id ?? "",
    name: b.name ?? b.brand_name ?? "",
    createdAt: b.createdAt ?? b.created_at ?? null,
  };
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
