import { useMemo, useState } from "react";
import {
  Plus,
  Store,
  AlertCircle,
  Phone,
  MapPin,
  Filter,
  X,
  Pencil,
  Trash2,
  Sparkles,
  Search,
} from "lucide-react";
import clsx from "clsx";
import CreateCustomerModal from "../../components/modals/CreateCustomerModal";
import StoreRecommendationsModal from "../../components/modals/StoreRecommendationsModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import Toast from "../../components/Toast";
import useCustomers from "../../hooks/useCustomers";
import useCreateCustomer from "../../hooks/useCreateCustomer";
import useUpdateCustomer from "../../hooks/useUpdateCustomer";
import useDeleteCustomer from "../../hooks/useDeleteCustomer";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "", label: "All" },
];

export default function CustomerManagementPage() {
  const [status, setStatus] = useState("active");
  const [search, setSearch] = useState("");
  const [formModal, setFormModal] = useState({ open: false, customer: null });
  const [recsTarget, setRecsTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  const customersQuery = useCustomers({ status });
  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();
  const deleteMutation = useDeleteCustomer();

  const customers = customersQuery.data?.data ?? [];

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.store_name?.toLowerCase().includes(q) ||
        c.owner_name?.toLowerCase().includes(q) ||
        String(c.contact_number ?? "").toLowerCase().includes(q) ||
        c.territory?.toLowerCase().includes(q) ||
        c.address?.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const showToast = (message, variant = "success") =>
    setToast({ open: true, message, variant });

  const openCreate = () => setFormModal({ open: true, customer: null });
  const openEdit = (customer) => setFormModal({ open: true, customer });
  const closeForm = () => setFormModal((s) => ({ ...s, open: false }));

  // Soft dup guard — same store + owner combo. Different stores can
  // legitimately share an owner, and same-named stores can have
  // different owners, so the *pair* is the key. Excludes the row being
  // edited so saving an unchanged record doesn't trip the guard.
  const isDuplicate = (storeName, ownerName, excludeId = null) =>
    customers.some(
      (c) =>
        c.id !== excludeId &&
        c.store_name?.toLowerCase() === storeName.toLowerCase() &&
        c.owner_name?.toLowerCase() === ownerName.toLowerCase()
    );

  const handleSubmit = async (form) => {
    const { storeName, ownerName } = form;
    if (formModal.customer) {
      if (isDuplicate(storeName, ownerName, formModal.customer.id)) {
        throw new Error(
          "Another customer with this store and owner combination already exists."
        );
      }
      try {
        const res = await updateMutation.mutateAsync({
          id: formModal.customer.id,
          ...form,
        });
        closeForm();
        showToast(res?.message || "Customer updated.");
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to update customer.";
        showToast(msg, "error");
        throw err;
      }
      return;
    }

    if (isDuplicate(storeName, ownerName)) {
      throw new Error(
        "A customer with this store and owner combination already exists."
      );
    }
    try {
      const res = await createMutation.mutateAsync(form);
      closeForm();
      showToast(res?.message || "Customer created successfully.");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to create customer.";
      showToast(msg, "error");
      throw err;
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      showToast(res?.message || "Customer deleted.");
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to delete customer.";
      showToast(msg, "error");
    }
  };

  return (
    <div className="px-4 lg:px-6 py-5 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
            Customer Management
          </h2>
          <p className="text-sm text-silver-600 mt-0.5">
            Manage customer stores, owners, and contact details.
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
          Create customer
        </button>
      </div>

      {/* Table card */}
      <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-silver-900/40 flex-wrap">
          <Store className="w-4 h-4 text-gold-400" strokeWidth={1.5} />
          <h3 className="text-sm font-medium text-silver-300">All customers</h3>

          {/* Search */}
          <div className="relative ml-2">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-silver-600" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search store / owner / contact / territory…"
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
                "text-silver-300 placeholder:text-silver-700 pl-8 pr-3 py-1 w-56",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            />
          </div>

          {/* Status filter */}
          <div className="flex items-center gap-1.5 ml-2">
            <Filter className="w-3.5 h-3.5 text-silver-600" strokeWidth={1.5} />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={clsx(
                "bg-brand-900/60 border border-silver-900/80 rounded-md text-xs",
                "text-silver-300 px-2 py-1 pr-7",
                "hover:border-silver-800 focus:outline-none focus:border-gold-500/60",
                "transition-colors"
              )}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {status && status !== "active" && (
              <button
                type="button"
                onClick={() => setStatus("active")}
                className="p-1 text-silver-600 hover:text-silver-300 rounded transition-colors"
                title="Reset to active"
              >
                <X className="w-3 h-3" strokeWidth={2} />
              </button>
            )}
          </div>

          {!customersQuery.isLoading && !customersQuery.isError && (
            <span className="ml-auto text-[11px] text-silver-600">
              {filteredCustomers.length} of {customers.length} total
              {customersQuery.isFetching && (
                <span className="ml-2 text-gold-400/80">Updating…</span>
              )}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
                <th className="px-5 py-2.5 font-semibold">Store</th>
                <th className="px-5 py-2.5 font-semibold">Owner</th>
                <th className="px-5 py-2.5 font-semibold">Contact</th>
                <th className="px-5 py-2.5 font-semibold">Address</th>
                <th className="px-5 py-2.5 font-semibold">Territory</th>
                <th className="px-5 py-2.5 font-semibold">Created</th>
                <th className="px-5 py-2.5 font-semibold text-right w-40">Actions</th>
              </tr>
            </thead>
            <tbody>
              {customersQuery.isLoading ? (
                <SkeletonRows rows={6} />
              ) : customersQuery.isError ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10">
                    <div className="flex items-start gap-2.5 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {customersQuery.error?.response?.data?.message ||
                          customersQuery.error?.message ||
                          "Failed to load customers."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-silver-600">
                    No customers found — create your first one.
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-silver-600">
                    No customers match "{search}".
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((c) => (
                  <CustomerRow
                    key={c.id}
                    customer={c}
                    onEdit={() => openEdit(c)}
                    onDelete={() => setDeleteTarget(c)}
                    onViewRecommendations={() => setRecsTarget(c)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <CreateCustomerModal
        open={formModal.open}
        customer={formModal.customer}
        onClose={closeForm}
        onSubmit={handleSubmit}
      />

      <StoreRecommendationsModal
        open={Boolean(recsTarget)}
        customer={recsTarget}
        onClose={() => setRecsTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete customer?"
        message={
          deleteTarget
            ? `"${deleteTarget.store_name}" will be removed. This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete customer"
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

function CustomerRow({ customer, onEdit, onDelete, onViewRecommendations }) {
  const initial = (customer.store_name || "?").charAt(0).toUpperCase();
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
            {customer.store_name || "—"}
          </span>
        </div>
      </td>
      <td className="px-5 py-3 text-silver-400 text-[13px]">
        {customer.owner_name || "—"}
      </td>
      <td className="px-5 py-3">
        {customer.contact_number ? (
          <a
            href={`tel:${customer.contact_number}`}
            className="inline-flex items-center gap-1.5 text-silver-400 hover:text-gold-400 text-[13px] transition-colors font-mono"
          >
            <Phone className="w-3 h-3 shrink-0" strokeWidth={1.75} />
            {customer.contact_number}
          </a>
        ) : (
          <span className="text-silver-700">—</span>
        )}
      </td>
      <td className="px-5 py-3 text-silver-500 text-[13px]">
        {customer.address ? (
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3 h-3 shrink-0 text-silver-700" strokeWidth={1.75} />
            <span className="truncate max-w-xs">{customer.address}</span>
          </span>
        ) : (
          "—"
        )}
      </td>
      <td className="px-5 py-3 text-silver-500 text-[13px]">
        {customer.territory ? (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-gold-400/10 text-gold-400 text-[10px] font-semibold uppercase tracking-wider">
            {customer.territory}
          </span>
        ) : (
          <span className="text-silver-700">—</span>
        )}
      </td>
      <td className="px-5 py-3 text-silver-500 text-[13px]">
        {formatDate(customer.createdAt)}
      </td>
      <td className="px-5 py-3">
        <div className="flex items-center justify-end gap-1">
          <IconButton
            onClick={onViewRecommendations}
            aria-label={`View product recommendations for ${customer.store_name}`}
            title="Product recommendations"
          >
            <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
          </IconButton>
          <IconButton
            onClick={onEdit}
            aria-label={`Edit ${customer.store_name}`}
            title="Edit"
          >
            <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
          </IconButton>
          <IconButton
            onClick={onDelete}
            aria-label={`Delete ${customer.store_name}`}
            title="Delete"
            variant="danger"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
          </IconButton>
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

function SkeletonRows({ rows = 6 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-t border-silver-900/30">
      <td className="px-5 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-silver-900/50 animate-pulse" />
          <div className="h-3 w-32 rounded bg-silver-900/50 animate-pulse" />
        </div>
      </td>
      <td className="px-5 py-3"><div className="h-3 w-24 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-28 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-40 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-20 rounded bg-silver-900/50 animate-pulse" /></td>
      <td className="px-5 py-3"><div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse ml-auto" /></td>
    </tr>
  ));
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
