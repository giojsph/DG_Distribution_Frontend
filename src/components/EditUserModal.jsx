import { useEffect, useState } from "react";
import { Mail, User, AlertCircle } from "lucide-react";
import clsx from "clsx";
import Modal from "./Modal";
import useUpdateUser from "../hooks/useUpdateUser";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Edit-user modal. Name + email only — the backend's update endpoint
 * doesn't accept a role change (see services/user.js for details), so
 * there's no role field here to avoid implying an edit that won't stick.
 */
export default function EditUserModal({ open, user, onClose, onSuccess }) {
  const [form, setForm] = useState({ name: "", email: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");

  const mutation = useUpdateUser({
    onSuccess: (data) => {
      setFieldErrors({});
      setServerError("");
      onSuccess?.(data);
    },
    onError: (err) => {
      const status = err.response?.status;
      const msg = err.response?.data?.message || err.response?.data?.error;
      if (status === 409) setServerError(msg || "That email is already in use.");
      else if (status === 400 || status === 422) setServerError(msg || "Please check the form for invalid values.");
      else if (status === 404) setServerError("This user no longer exists.");
      else setServerError(msg || "Unable to update user. Please try again.");
    },
  });

  // Re-seed the form whenever a different user is opened for editing.
  useEffect(() => {
    if (open && user) {
      setForm({ name: user.name || "", email: user.email || "" });
      setFieldErrors({});
      setServerError("");
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user]);

  const update = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const validate = () => {
    const errors = {};
    if (!form.name.trim()) errors.name = "Name is required.";
    if (!form.email.trim()) errors.email = "Email is required.";
    else if (!EMAIL_RE.test(form.email.trim())) errors.email = "Enter a valid email.";
    return errors;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mutation.isPending || !user) return;
    const errors = validate();
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }
    setServerError("");
    mutation.mutate({
      id: user.id ?? user._id,
      name: form.name.trim(),
      email: form.email.trim(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={mutation.isPending ? undefined : onClose}
      title="Edit user"
      description={
        user ? `Update ${user.name || user.email || "this user"}'s account details.` : undefined
      }
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {serverError && (
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>{serverError}</span>
          </div>
        )}

        <Field label="Full name" icon={User} error={fieldErrors.name}>
          <input
            type="text"
            value={form.name}
            onChange={update("name")}
            placeholder="Jane Doe"
            autoComplete="name"
            disabled={mutation.isPending}
            className={inputClass(fieldErrors.name)}
          />
        </Field>

        <Field label="Email address" icon={Mail} error={fieldErrors.email}>
          <input
            type="email"
            value={form.email}
            onChange={update("email")}
            placeholder="jane@company.com"
            autoComplete="email"
            disabled={mutation.isPending}
            className={inputClass(fieldErrors.email)}
          />
        </Field>

        <div className="flex items-center justify-end gap-2 pt-2 -mx-5 -mb-5 px-5 py-4 mt-5 border-t border-silver-900/60 bg-brand-900/30 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            disabled={mutation.isPending}
            className="px-4 py-2 rounded-lg text-sm font-medium text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className={clsx(
              "px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150",
              "bg-gold-400 text-on-gold hover:bg-gold-300 active:scale-[0.98]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-800",
              "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            )}
          >
            {mutation.isPending ? (
              <span className="inline-flex items-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Saving...
              </span>
            ) : (
              "Save changes"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ── helpers ────────────────────────────────────────── */

const inputClass = (hasError) =>
  clsx(
    "block w-full rounded-lg border bg-brand-900/60 pl-10 pr-4 py-2.5",
    "text-sm text-silver-200 placeholder:text-silver-700",
    "transition-colors duration-150",
    "focus:outline-none focus:ring-1",
    hasError
      ? "border-red-500/50 focus:border-red-500/70 focus:ring-red-500/30"
      : "border-silver-900/80 hover:border-silver-800 focus:border-gold-500/60 focus:ring-gold-500/30",
    "disabled:opacity-60 disabled:cursor-not-allowed"
  );

function Field({ label, icon: Icon, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-silver-300 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
          {Icon && <Icon className="h-4 w-4 text-silver-600" strokeWidth={1.5} />}
        </div>
        {children}
      </div>
      {error ? <p className="text-[11px] text-red-400 mt-1">{error}</p> : null}
    </div>
  );
}
