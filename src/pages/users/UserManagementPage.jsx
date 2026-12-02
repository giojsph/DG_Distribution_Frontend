import { useMemo, useState } from "react";
import {
  UserPlus,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Users as UsersIcon,
  Pencil,
  Power,
  PowerOff,
  Target,
  BarChart3,
  Search,
} from "lucide-react";
import clsx from "clsx";
import useAuth from "../../hooks/useAuth";
import useUsers from "../../hooks/useUsers";
import useToggleUserActive from "../../hooks/useToggleUserActive";
import CreateUserModal from "../../components/CreateUserModal";
import EditUserModal from "../../components/EditUserModal";
import SetQuotaModal from "../../components/modals/SetQuotaModal";
import SetPerformanceTargetModal from "../../components/modals/SetPerformanceTargetModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import Toast from "../../components/Toast";

const PAGE_SIZE = 10;

export default function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [quotaTarget, setQuotaTarget] = useState(null);
  const [targetAgent, setTargetAgent] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [toast, setToast] = useState({ open: false, message: "", variant: "success" });

  const { data, isLoading, isError, error, isFetching } = useUsers(page, PAGE_SIZE);
  const toggleActiveMutation = useToggleUserActive();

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

  // Search is client-side over the current page only — the users endpoint
  // doesn't expose a name/email filter today. When it does, lift this into
  // the query params and drop the local filter (see InventoryManagementPage
  // for the same pattern).
  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q)
    );
  }, [users, search]);

  // Non-admins can't reach this page at all — RoleRoute (src/routes/RoleRoute.jsx)
  // redirects them to /dashboard before this component ever mounts.

  const showToast = (message, variant = "success") =>
    setToast({ open: true, message, variant });

  const handleToggleActive = async (targetUser, active) => {
    try {
      const res = await toggleActiveMutation.mutateAsync({
        id: targetUser.id ?? targetUser._id,
        active,
      });
      showToast(
        res?.message ||
          (active ? `Activated "${targetUser.name || targetUser.email}".` : `Deactivated "${targetUser.name || targetUser.email}".`)
      );
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        (active ? "Failed to activate user." : "Failed to deactivate user.");
      showToast(msg, "error");
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    const target = deactivateTarget;
    setDeactivateTarget(null);
    await handleToggleActive(target, false);
  };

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
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-silver-900/40 flex-wrap">
          <UsersIcon className="w-4 h-4 text-gold-400" strokeWidth={1.5} />
          <h3 className="text-sm font-medium text-silver-300">All users</h3>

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
                <th className="px-5 py-2.5 font-semibold text-right w-72">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <SkeletonRows rows={PAGE_SIZE} />
              ) : isError ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10">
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
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-silver-600">
                    {search
                      ? `No users on this page match "${search}".`
                      : "No users found."}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <UserRow
                    key={u.id ?? u._id ?? u.email}
                    user={u}
                    isSelf={
                      Boolean(currentUser?.id) &&
                      (u.id ?? u._id) === currentUser.id
                    }
                    pending={
                      toggleActiveMutation.isPending &&
                      toggleActiveMutation.variables?.id === (u.id ?? u._id)
                    }
                    onEdit={() => setEditTarget(u)}
                    onActivate={() => handleToggleActive(u, true)}
                    onDeactivate={() => setDeactivateTarget(u)}
                    onSetQuota={() => setQuotaTarget(u)}
                    onSetTargets={() => setTargetAgent(u)}
                  />
                ))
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
          showToast(data?.message || "User created successfully.");
        }}
      />

      {/* Edit user modal */}
      <EditUserModal
        open={Boolean(editTarget)}
        user={editTarget}
        onClose={() => setEditTarget(null)}
        onSuccess={(data) => {
          setEditTarget(null);
          showToast(data?.message || "User updated successfully.");
        }}
      />

      {/* Set quota modal */}
      <SetQuotaModal
        open={Boolean(quotaTarget)}
        agent={quotaTarget}
        onClose={() => setQuotaTarget(null)}
        onSuccess={(data) => {
          setQuotaTarget(null);
          showToast(data?.message || "Quota saved.");
        }}
      />

      {/* Set performance target modal */}
      <SetPerformanceTargetModal
        open={Boolean(targetAgent)}
        agent={targetAgent}
        onClose={() => setTargetAgent(null)}
        onSuccess={(data) => {
          setTargetAgent(null);
          showToast(data?.message || "Performance target saved.");
        }}
      />

      {/* Deactivate confirmation */}
      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleConfirmDeactivate}
        title="Deactivate this user?"
        message={
          deactivateTarget
            ? `"${deactivateTarget.name || deactivateTarget.email}" will immediately lose access to the system. They can be reactivated later.`
            : ""
        }
        confirmLabel="Deactivate"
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

function UserRow({ user, isSelf, pending, onEdit, onActivate, onDeactivate, onSetQuota, onSetTargets }) {
  const initial = (user.name || user.email || "?").charAt(0).toUpperCase();
  const isActive = user.status
    ? String(user.status).toLowerCase() === "active"
    : user.isActive ?? user.active ?? true;
  // Quotas only apply to agents — the backend 403s a quota assigned to an admin.
  const isAgent = String(user.role || "").toUpperCase() === "USER";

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
      <td className="px-5 py-3">
        <div className="flex items-center justify-end gap-1.5">
          <ActionButton
            onClick={onEdit}
            disabled={pending}
            aria-label={`Edit ${user.name || user.email}`}
            title="Edit"
          >
            <Pencil className="w-3 h-3" strokeWidth={2.5} />
            Edit
          </ActionButton>
          {isAgent && (
            <ActionButton
              onClick={onSetQuota}
              disabled={pending}
              aria-label={`Set quota for ${user.name || user.email}`}
              title="Set quota"
            >
              <Target className="w-3 h-3" strokeWidth={2.5} />
              Quota
            </ActionButton>
          )}
          {isAgent && (
            <ActionButton
              onClick={onSetTargets}
              disabled={pending}
              aria-label={`Set performance targets for ${user.name || user.email}`}
              title="Set performance targets"
            >
              <BarChart3 className="w-3 h-3" strokeWidth={2.5} />
              Targets
            </ActionButton>
          )}
          {isActive ? (
            <ActionButton
              variant="danger"
              onClick={onDeactivate}
              disabled={pending || isSelf}
              aria-label={`Deactivate ${user.name || user.email}`}
              title={isSelf ? "You can't deactivate your own account" : "Deactivate"}
            >
              <PowerOff className="w-3 h-3" strokeWidth={2.5} />
              Deactivate
            </ActionButton>
          ) : (
            <ActionButton
              variant="positive"
              onClick={onActivate}
              disabled={pending}
              aria-label={`Activate ${user.name || user.email}`}
              title="Activate"
            >
              <Power className="w-3 h-3" strokeWidth={2.5} />
              Activate
            </ActionButton>
          )}
        </div>
      </td>
    </tr>
  );
}

function ActionButton({ children, variant, ...rest }) {
  return (
    <button
      type="button"
      {...rest}
      className={clsx(
        "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors",
        variant === "danger" &&
          "text-red-400 hover:text-red-300 hover:bg-red-500/10 ring-1 ring-red-500/20",
        variant === "positive" &&
          "text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 ring-1 ring-emerald-500/20",
        !variant &&
          "text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 ring-1 ring-silver-800",
        "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
      )}
    >
      {children}
    </button>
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
      <td className="px-5 py-3">
        <div className="h-3 w-24 rounded bg-silver-900/50 animate-pulse ml-auto" />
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
