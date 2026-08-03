import { useEffect, useState } from "react";
import { Store, User, Phone, MapPin } from "lucide-react";
import clsx from "clsx";
import Modal from "../Modal";

/**
 * Create / Edit customer modal. When `customer` is supplied the form
 * pre-fills and the title flips to "Edit customer". Shape mirrors the
 * Brand / Model / Product modals so the UX feels native to the app.
 *
 * onSubmit({ storeName, ownerName, contactNumber, address }) returns a
 * Promise; the modal drives loading + inline error from it.
 */
export default function CreateCustomerModal({
  open,
  onClose,
  onSubmit,
  customer = null,
}) {
  const isEdit = Boolean(customer);

  const [storeName, setStoreName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setStoreName(customer?.store_name ?? "");
    setOwnerName(customer?.owner_name ?? "");
    setContactNumber(customer?.contact_number ?? "");
    setAddress(customer?.address ?? "");
    setError("");
    setSubmitting(false);
  }, [open, customer]);

  const t = {
    storeName: storeName.trim(),
    ownerName: ownerName.trim(),
    contactNumber: contactNumber.trim(),
    address: address.trim(),
  };
  const canSubmit =
    t.storeName.length > 0 &&
    t.ownerName.length > 0 &&
    t.contactNumber.length > 0 &&
    t.address.length > 0 &&
    !submitting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      await onSubmit?.(t);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Something went wrong. Please try again.";
      setError(msg);
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={submitting ? undefined : onClose}
      title={isEdit ? "Edit customer" : "Create customer"}
      description={
        isEdit
          ? "Update store details, owner, contact, or address."
          : "Add a new customer store to the directory."
      }
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
            {error}
          </div>
        )}

        <Field
          label="Store name"
          icon={Store}
          value={storeName}
          onChange={setStoreName}
          placeholder="e.g. Ray's Store"
          autoFocus
          disabled={submitting}
        />

        <Field
          label="Owner name"
          icon={User}
          value={ownerName}
          onChange={setOwnerName}
          placeholder="e.g. John Ray"
          disabled={submitting}
        />

        <Field
          label="Contact number"
          icon={Phone}
          value={contactNumber}
          onChange={setContactNumber}
          placeholder="e.g. 09123456789"
          inputMode="tel"
          disabled={submitting}
        />

        <Field
          label="Address"
          icon={MapPin}
          value={address}
          onChange={setAddress}
          placeholder="e.g. 12-28 St. Nazareth"
          disabled={submitting}
        />

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 -mx-5 -mb-5 px-5 py-4 mt-5 border-t border-silver-900/60 bg-brand-900/30 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 rounded-lg text-sm font-medium text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className={clsx(
              "px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150",
              "bg-gold-400 text-on-gold hover:bg-gold-300 active:scale-[0.98]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-800",
              "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
            )}
          >
            {submitting ? (
              <span className="inline-flex items-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {isEdit ? "Saving..." : "Creating..."}
              </span>
            ) : isEdit ? (
              "Save changes"
            ) : (
              "Create customer"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Field({
  label,
  icon: Icon,
  value,
  onChange,
  placeholder,
  autoFocus,
  inputMode,
  disabled,
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-silver-300 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
          <Icon className="h-4 w-4 text-silver-600" strokeWidth={1.5} />
        </div>
        <input
          type="text"
          autoFocus={autoFocus}
          inputMode={inputMode}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={clsx(
            "block w-full rounded-lg border bg-brand-900/60 pl-10 pr-4 py-2.5",
            "text-sm text-silver-200 placeholder:text-silver-700",
            "border-silver-900/80 hover:border-silver-800",
            "focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30",
            "transition-colors duration-150",
            "disabled:opacity-60 disabled:cursor-not-allowed"
          )}
        />
      </div>
    </div>
  );
}
