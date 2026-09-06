import { useMemo, useState } from "react";
import { Plus, Boxes, Pencil, Trash2, AlertCircle, Search } from "lucide-react";
import clsx from "clsx";
import CreateModelModal from "../../components/modals/CreateModelModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import Toast from "../../components/Toast";
import useModels from "../../hooks/useModels";
import useCreateModel from "../../hooks/useCreateModel";
import useUpdateModel from "../../hooks/useUpdateModel";
import useDeleteModel from "../../hooks/useDeleteModel";
import useBrands from "../../hooks/useBrands";

export default function ModelManagementPage() {
  const modelsQuery = useModels();
  const brandsQuery = useBrands();
  const createMutation = useCreateModel();
  const updateMutation = useUpdateModel();
  const deleteMutation = useDeleteModel();

  const [formModal, setFormModal] = useState({ open: false, model: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  // Tolerant payload reads — backend uses `data` for models and `result`
  // for brands, but allow either shape so a future API tweak doesn't
  // silently break the page.
  const models = readList(modelsQuery.data);
  const brandList = readList(brandsQuery.data).map((b) => ({
    id: b.id,
    name: b.brand_name ?? b.name ?? "",
  }));

  const filteredModels = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return models;
    return models.filter(
      (m) =>
        m.model_name?.toLowerCase().includes(q) ||
        m.brand_name?.toLowerCase().includes(q)
    );
  }, [models, search]);

  const openCreate = () => setFormModal({ open: true, model: null });
  const openEdit = (model) => setFormModal({ open: true, model });
  const closeForm = () => setFormModal((s) => ({ ...s, open: false }));

  const showToast = (message, variant = "success") =>
    setToast({ open: true, message, variant });

  // Dup guard: same (model_name, brand_name) pair. Different brands
  // legitimately ship same-named models.
  const isDuplicate = (modelName, brandName, excludeId = null) =>
    models.some(
      (m) =>
        m.id !== excludeId &&
        m.model_name?.toLowerCase() === modelName.toLowerCase() &&
        m.brand_name?.toLowerCase() === brandName.toLowerCase()
    );

  const handleSubmit = async ({ name, brandId }) => {
    const brandName = brandList.find((b) => b.id === brandId)?.name ?? "";

    if (formModal.model) {
      // Edit — real PATCH /api/model/:id
      if (isDuplicate(name, brandName, formModal.model.id)) {
        throw new Error(
          "Another model with this name already exists for this brand."
        );
      }
      try {
        await updateMutation.mutateAsync({
          id: formModal.model.id,
          brandId,
          modelName: name,
          // brandName lets the hook patch the cache synchronously
          // (PATCH response only carries brand_id, not the joined name).
          brandName,
        });
        closeForm();
        showToast("Model updated.");
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to update model.";
        showToast(msg, "error");
        throw err;
      }
      return;
    }

    // Create — real API
    if (isDuplicate(name, brandName)) {
      throw new Error("A model with this name already exists for this brand.");
    }

    try {
      await createMutation.mutateAsync({ brandId, modelName: name });
      // useCreateModel invalidates ['models'] — list refetches automatically
      // and the joined brand_name comes back from the server.
      closeForm();
      showToast("Model created successfully.");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to create model.";
      showToast(msg, "error");
      throw err; // surfaces inline in the modal too
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      showToast(res?.message || "Model deleted.");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to delete model.";
      showToast(msg, "error");
    }
  };

  return (
    <div className="px-4 lg:px-6 py-5 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
            Model Management
          </h2>
          <p className="text-sm text-silver-600 mt-0.5">
            Manage product models under specific brands.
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
          Create model
        </button>
      </div>

      {/* Table card */}
      <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-silver-900/40 flex-wrap">
          <Boxes className="w-4 h-4 text-gold-400" strokeWidth={1.5} />
          <h3 className="text-sm font-medium text-silver-300">All models</h3>

          {/* Search */}
          <div className="relative ml-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search model / brand…"
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
                "text-silver-300 placeholder:text-silver-700 pl-8 pr-3 py-1 w-48",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            />
          </div>

          {!modelsQuery.isLoading && !modelsQuery.isError && (
            <span className="ml-auto text-[11px] text-silver-600">
              {filteredModels.length} of {models.length} total
              {modelsQuery.isFetching && (
                <span className="ml-2 text-gold-400/80">Updating…</span>
              )}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
                <th className="px-5 py-2.5 font-semibold">Model name</th>
                <th className="px-5 py-2.5 font-semibold">Brand</th>
                <th className="px-5 py-2.5 font-semibold">Created</th>
                <th className="px-5 py-2.5 font-semibold text-right w-32">Actions</th>
              </tr>
            </thead>
            <tbody>
              {modelsQuery.isLoading ? (
                <SkeletonRows rows={6} />
              ) : modelsQuery.isError ? (
                <tr>
                  <td colSpan={4} className="px-5 py-10">
                    <div className="flex items-start gap-2.5 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {modelsQuery.error?.response?.data?.message ||
                          modelsQuery.error?.message ||
                          "Failed to load models."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : models.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-sm text-silver-600">
                    No models yet — create your first one.
                  </td>
                </tr>
              ) : filteredModels.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-sm text-silver-600">
                    No models match "{search}".
                  </td>
                </tr>
              ) : (
                filteredModels.map((model) => (
                  <tr
                    key={model.id}
                    className="border-t border-silver-900/30 hover:bg-brand-900/20 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-md bg-brand-700 ring-1 ring-silver-800 flex items-center justify-center shrink-0">
                          <span className="text-[10px] text-silver-400 font-semibold">
                            {(model.model_name || "?").charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="text-silver-200 font-medium">
                          {model.model_name || "—"}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-gold-400/10 text-gold-400 text-[10px] font-semibold uppercase tracking-wider font-mono">
                        {model.brand_name || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-silver-500 text-[13px]">
                      {formatDate(model.createdAt)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <IconButton
                          onClick={() => openEdit(model)}
                          aria-label={`Edit ${model.model_name}`}
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </IconButton>
                        <IconButton
                          onClick={() => setDeleteTarget(model)}
                          aria-label={`Delete ${model.model_name}`}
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
      <CreateModelModal
        open={formModal.open}
        model={formModal.model}
        brands={brandList}
        onClose={closeForm}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete model?"
        message={
          deleteTarget
            ? `"${deleteTarget.model_name}" will be removed. This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete model"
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
        <div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse" />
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
 * Tolerant list reader — accepts `{ data: [...] }`, `{ result: [...] }`,
 * `{ items: [...] }`, or a bare array. Used for both models and brands.
 */
function readList(payload) {
  if (Array.isArray(payload)) return payload;
  return (
    payload?.data ?? payload?.result ?? payload?.items ?? payload?.brands ?? []
  );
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
