import { useMemo, useState } from "react";
import { Plus, Layers, Pencil, AlertCircle, Search } from "lucide-react";
import clsx from "clsx";
import CreateCategoryModal from "../../components/modals/CreateCategoryModal";
import Toast from "../../components/Toast";
import useCategories from "../../hooks/useCategories";
import useCreateCategory from "../../hooks/useCreateCategory";
import useUpdateCategory from "../../hooks/useUpdateCategory";

/**
 * Admin category management. Categories can be created and renamed but
 * not deleted — the backend has no delete endpoint because products
 * reference a category by id.
 */
export default function CategoryManagementPage() {
  const { data, isLoading, isError, error, isFetching } = useCategories();
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();

  const [formModal, setFormModal] = useState({ open: false, category: null });
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  const categories = data?.data ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.name.toLowerCase().includes(q));
  }, [categories, search]);

  const openCreate = () => setFormModal({ open: true, category: null });
  const openEdit = (category) => setFormModal({ open: true, category });
  const closeForm = () => setFormModal((s) => ({ ...s, open: false }));

  const showToast = (message, variant = "success") =>
    setToast({ open: true, message, variant });

  // UI-level duplicate guard — the server stays the source of truth, this
  // just saves a round-trip when the duplicate is visible in the table.
  const isDuplicateName = (name, excludeId = null) =>
    categories.some(
      (c) => c.id !== excludeId && c.name.toLowerCase() === name.toLowerCase()
    );

  const handleSubmit = async (name) => {
    const editing = formModal.category;
    if (isDuplicateName(name, editing?.id ?? null)) {
      throw new Error("A category with this name already exists.");
    }
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, name });
        closeForm();
        showToast("Category updated.");
      } else {
        await createMutation.mutateAsync(name);
        closeForm();
        showToast("Category created successfully.");
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        (editing ? "Failed to update category." : "Failed to create category.");
      showToast(msg, "error");
      // Re-throw so the modal surfaces the message inline and stays open.
      throw err;
    }
  };

  return (
    <div className="px-4 lg:px-6 py-5 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
            Category Management
          </h2>
          <p className="text-sm text-silver-600 mt-0.5">
            Add and rename the categories products are grouped under.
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
          Create category
        </button>
      </div>

      {/* Table card */}
      <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-silver-900/40 flex-wrap">
          <Layers className="w-4 h-4 text-gold-400" strokeWidth={1.5} />
          <h3 className="text-sm font-medium text-silver-300">All categories</h3>

          <div className="relative ml-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories…"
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
              {filtered.length} of {categories.length} total
              {isFetching && <span className="ml-2 text-gold-400/80">Updating…</span>}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
                <th className="px-5 py-2.5 font-semibold">Category name</th>
                <th className="px-5 py-2.5 font-semibold text-right w-32">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <SkeletonRows rows={6} />
              ) : isError ? (
                <tr>
                  <td colSpan={2} className="px-5 py-10">
                    <div className="flex items-start gap-2.5 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {error?.response?.data?.message ||
                          error?.message ||
                          "Failed to load categories."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-5 py-12 text-center text-sm text-silver-600">
                    No categories yet — create your first one.
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-5 py-12 text-center text-sm text-silver-600">
                    No categories match "{search}".
                  </td>
                </tr>
              ) : (
                filtered.map((category) => (
                  <tr
                    key={category.id}
                    className="border-t border-silver-900/30 hover:bg-brand-900/20 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-md bg-brand-700 ring-1 ring-silver-800 flex items-center justify-center shrink-0">
                          <span className="text-[10px] text-silver-400 font-semibold">
                            {category.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="text-silver-200 font-medium">{category.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => openEdit(category)}
                          aria-label={`Edit ${category.name}`}
                          title="Edit"
                          className="p-1.5 rounded-md transition-colors text-silver-500 hover:text-silver-200 hover:bg-silver-900/50"
                        >
                          <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CreateCategoryModal
        open={formModal.open}
        category={formModal.category}
        onClose={closeForm}
        onSubmit={handleSubmit}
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
        <div className="h-3 w-8 rounded bg-silver-900/50 animate-pulse ml-auto" />
      </td>
    </tr>
  ));
}
