import { useEffect, useState } from "react";
import { Mail, User, Lock, ShieldCheck, AlertCircle } from "lucide-react";
import clsx from "clsx";
import Modal from "./Modal";
import useCreateUser from "../hooks/useCreateUser";

// Must match the backend's Role enum exactly (Prisma schema: USER | ADMIN).
// "Agent" is the label field agents see themselves called throughout the
// app — the value sent to the API stays "USER".
const ROLES = [
  { value: "ADMIN", label: "Admin" },
  { value: "USER", label: "Agent" },
];

const INITIAL = { name: "", email: "", password: "", role: "USER" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CreateUserModal({ open, onClose, onSuccess }) {
  const [form, setForm] = useState(INITIAL);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");

  const mutation = useCreateUser({
    onSuccess: (data) => {
      setForm(INITIAL);
      setFieldErrors({});
      setServerError("");
      onSuccess?.(data);
    },
    onError: (err) => {
      const status = err.response?.status;
      const msg = err.response?.data?.message || err.response?.data?.error;
      if (status === 403) setServerError("You don't have permission to create users.");
      else if (status === 409) setServerError(msg || "A user with this email already exists.");
      else if (status === 400 || status === 422) setServerError(msg || "Please check the form for invalid values.");
      else setServerError(msg || "Unable to create user. Please try again.");
    },
  });

  // Reset state whenever the modal closes
  useEffect(() => {
    if (!open) {
      setForm(INITIAL);
      setFieldErrors({});
      setServerError("");
      mutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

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
    if (!form.password) errors.password = "Password is required.";
    else if (form.password.length < 6) errors.password = "Must be at least 6 characters.";
    if (!form.role) errors.role = "Role is required.";
    return errors;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mutation.isPending) return;
    const errors = validate();
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }
    setServerError("");
    mutation.mutate({
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role,
    });
  };

  return (
    <Modal
      open={open}
      onClose={mutation.isPending ? undefined : onClose}
      title="Create new user"
      description="Add a teammate and assign their access role."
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

        <Field
          label="Temporary password"
          icon={Lock}
          error={fieldErrors.password}
          hint="User can change this after first login."
        >
          <input
            type="text"
            value={form.password}
            onChange={update("password")}
            placeholder="Minimum 6 characters"
            autoComplete="new-password"
            disabled={mutation.isPending}
            className={inputClass(fieldErrors.password)}
          />
        </Field>

        <Field label="Role" icon={ShieldCheck} error={fieldErrors.role}>
          <select
            value={form.role}
            onChange={update("role")}
            disabled={mutation.isPending}
            className={clsx(inputClass(fieldErrors.role), "appearance-none cursor-pointer")}
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value} className="bg-brand-800">
                {r.label}
              </option>
            ))}
          </select>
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
                Creating...
              </span>
            ) : (
              "Create user"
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

function Field({ label, icon: Icon, hint, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-silver-300 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
          <Icon className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
        </div>
        {children}
      </div>
      {error ? (
        <p className="text-[11px] text-red-400 mt-1">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-silver-700 mt-1">{hint}</p>
      ) : null}
    </div>
  );
}
