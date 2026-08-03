import { useState } from "react";
import {
  UserPlus,
  ShieldAlert,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Users as UsersIcon,
} from "lucide-react";
import clsx from "clsx";
import useAuth from "../../hooks/useAuth";
import useUsers from "../../hooks/useUsers";
import CreateUserModal from "../../components/CreateUserModal";
import Toast from "../../components/Toast";

const PAGE_SIZE = 10;

export default function UserManagementPage() {
  const { isAdmin, role } = useAuth();
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  const { data, isLoading, isError, error, isFetching } = useUsers(page, PAGE_SIZE);

  // Tolerant response shape parsing — backend may use users/data/items
  // and meta may live on data.meta, data.pagination, or be flat on the root.
  const users = data?.users ?? data?.data ?? data?.items ?? [];
  const meta = data?.meta ?? data?.pagination ?? data ?? {};
  const currentPage = Number(meta.page ?? page) || page;
  const totalPages =
    Number(meta.totalPages ?? meta.pages ?? meta.total_pages) ||
    (meta.total && meta.limit ? Math.max(1, Math.ceil(meta.total / meta.limit)) : 1);
  const total = Number(meta.total ?? meta.totalItems ?? users.length) || 0;
  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  /* ── Non-admin gate ─────────────────────────────────── */

  if (!isAdmin) {
    return (
      <div className="px-4 lg:px-6 py-5">
        <PageHeader />
        <div className="max-w-xl rounded-xl border border-silver-900/60 bg-brand-800/40 p-8 flex items-start gap-4">
          <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5 text-red-400" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="text-silver-200 font-semibold text-base">
              Admin access required
            </h3>
            <p className="text-sm text-silver-500 mt-1 leading-relaxed">
              Managing user accounts is restricted to administrators. Your
              current role is{" "}
              <span className="text-silver-300 font-medium">
                {role || "unverified"}
              </span>
              . Contact a system administrator if you believe this is an error.
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* ── Admin view ─────────────────────────────────────── */

  return (
    <div className="px-4 lg:px-6 py-5 space-y-5">
      {/* Header row */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <PageHeader />
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className={clsx(
            "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold",
            "bg-gold-400 text-on-gold hover:bg-gold-300 active:scale-[0.98] transition-all duration-150",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-900"
          )}
        >
          <UserPlus className="w-4 h-4" strokeWidth={1.75} />
          Create user
        </button>
      </div>

      {/* Table card */}
      <div className="rounded-xl border border-silver-900/60 bg-brand-800/40 overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-silver-900/40">
          <UsersIcon className="w-4 h-4 text-gold-400" strokeWidth={1.5} />
          <h3 className="text-sm font-medium text-silver-300">All users</h3>
          {!isLoading && !isError && (
            <span className="ml-auto text-[11px] text-silver-600">
              {total > 0 ? `${total} total` : ""}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-silver-600 bg-brand-900/30">
                <th className="px-5 py-2.5 font-semibold">Name</th>
                <th className="px-5 py-2.5 font-semibold">Email</th>
                <th className="px-5 py-2.5 font-semibold">Role</th>
                <th className="px-5 py-2.5 font-semibold">Status</th>
                <th className="px-5 py-2.5 font-semibold">Created</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <SkeletonRows rows={PAGE_SIZE} />
              ) : isError ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10">
                    <div className="flex items-start gap-2.5 text-sm text-red-400">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {error?.response?.data?.message ||
                          error?.message ||
                          "Failed to load users."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-silver-600">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => <UserRow key={u.id ?? u._id ?? u.email} user={u} />)
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!isLoading && !isError && users.length > 0 && (
          <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-silver-900/40">
            <div className="text-[11px] text-silver-600">
              Page <span className="text-silver-400">{currentPage}</span> of{" "}
              <span className="text-silver-400">{totalPages}</span>
              {isFetching && <span className="ml-2 text-gold-400/80">Updating…</span>}
            </div>
            <div className="flex items-center gap-2">
              <PageButton
                disabled={!hasPrev || isFetching}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2} />
                Previous
              </PageButton>
              <PageButton
                disabled={!hasNext || isFetching}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" strokeWidth={2} />
              </PageButton>
            </div>
          </div>
        )}
      </div>

      {/* Create user modal */}
      <CreateUserModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={(data) => {
          setModalOpen(false);
          setToast({
            open: true,
            variant: "success",
            message: data?.message || "User created successfully.",
          });
        }}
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

/* ── Sub-components ─────────────────────────────────── */

function PageHeader() {
  return (
    <div>
      <h2 className="text-lg font-semibold text-silver-200 tracking-tight">
        User Management
      </h2>
      <p className="text-sm text-silver-600 mt-0.5">
        View, create, and manage user accounts and access roles.
      </p>
    </div>
  );
}

function UserRow({ user }) {
  const initial = (user.name || user.email || "?").charAt(0).toUpperCase();
  const isActive = user.status
    ? String(user.status).toLowerCase() === "active"
    : user.isActive ?? user.active ?? true;

  return (
    <tr className="border-t border-silver-900/30 hover:bg-brand-900/20 transition-colors">
      <td className="px-5 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-brand-700 flex items-center justify-center ring-1 ring-silver-800 shrink-0">
            <span className="text-[10px] text-silver-400 font-semibold">
              {initial}
            </span>
          </div>
          <span className="text-silver-200 font-medium truncate">
            {user.name || "—"}
          </span>
        </div>
      </td>
      <td className="px-5 py-3 text-silver-400 truncate">{user.email || "—"}</td>
      <td className="px-5 py-3">
        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-gold-400/10 text-gold-400 text-[10px] font-semibold uppercase tracking-wider font-mono">
          {user.role || "—"}
        </span>
      </td>
      <td className="px-5 py-3">
        <StatusBadge active={isActive} />
      </td>
      <td className="px-5 py-3 text-silver-500 text-[13px]">
        {formatDate(user.createdAt || user.created_at)}
      </td>
    </tr>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider",
        active
          ? "bg-emerald-500/10 text-emerald-400"
          : "bg-silver-900/60 text-silver-500"
      )}
    >
      <span
        className={clsx(
          "w-1.5 h-1.5 rounded-full",
          active ? "bg-emerald-400" : "bg-silver-600"
        )}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function SkeletonRows({ rows = 10 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i} className="border-t border-silver-900/30">
      <td className="px-5 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-silver-900/50 animate-pulse" />
          <div className="h-3 w-28 rounded bg-silver-900/50 animate-pulse" />
        </div>
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-44 rounded bg-silver-900/50 animate-pulse" />
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-16 rounded bg-silver-900/50 animate-pulse" />
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-14 rounded bg-silver-900/50 animate-pulse" />
      </td>
      <td className="px-5 py-3">
        <div className="h-3 w-20 rounded bg-silver-900/50 animate-pulse" />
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
