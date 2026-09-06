import { useEffect, useRef, useState } from "react";
import { Camera, ImageOff, RefreshCw, RotateCcw, Trash2, UploadCloud } from "lucide-react";
import clsx from "clsx";

const DEFAULT_ACCEPT = "image/jpeg,image/png,image/gif,image/webp";

/**
 * Generic file picker: local type/size validation, image preview, replace,
 * remove, and (via `uploading`/`progress`/`uploadError`/`onRetry`) surfacing
 * an in-flight upload's progress and letting the caller retry a failed one
 * without asking the user to re-pick the file.
 *
 * This component only handles the FILE — it doesn't upload anything
 * itself. The caller owns the actual mutation and passes its state back in.
 */
export default function FileUpload({
  value,
  onChange,
  accept = DEFAULT_ACCEPT,
  maxSizeBytes = 5 * 1024 * 1024,
  disabled = false,
  captureMode, // e.g. "environment" — hints mobile browsers to open the camera
  uploading = false,
  progress, // 0-100, optional
  uploadError,
  onRetry,
  label = "Photo",
}) {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [localError, setLocalError] = useState("");

  // Build/release an object URL for whatever file is currently selected —
  // revoke the old one on every change so we don't leak blob URLs.
  useEffect(() => {
    if (!value) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(value);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const acceptedTypes = accept.split(",").map((t) => t.trim());

  const validate = (file) => {
    if (!acceptedTypes.includes(file.type)) {
      return "That file type isn't supported. Use JPEG, PNG, GIF, or WEBP.";
    }
    if (file.size > maxSizeBytes) {
      return `File is too large — max ${(maxSizeBytes / (1024 * 1024)).toFixed(0)}MB.`;
    }
    return "";
  };

  const handleFiles = (fileList) => {
    const file = fileList?.[0];
    if (!file) return;
    const err = validate(file);
    if (err) {
      setLocalError(err);
      return;
    }
    setLocalError("");
    onChange?.(file);
  };

  const openPicker = () => {
    if (disabled || uploading) return;
    inputRef.current?.click();
  };

  const remove = (e) => {
    e.stopPropagation();
    onChange?.(null);
    setLocalError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div>
      {label && <label className="block text-sm font-medium text-silver-300 mb-1.5">{label}</label>}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        capture={captureMode}
        onChange={(e) => handleFiles(e.target.files)}
        disabled={disabled || uploading}
        className="hidden"
      />

      {!value ? (
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled || uploading}
          className={clsx(
            "w-full flex flex-col items-center justify-center gap-2 py-8 rounded-lg border-2 border-dashed",
            "border-silver-800 hover:border-silver-700 hover:bg-silver-900/20 transition-colors",
            "disabled:opacity-60 disabled:cursor-not-allowed"
          )}
        >
          <UploadCloud className="w-6 h-6 text-silver-600" strokeWidth={1.5} />
          <span className="text-sm text-silver-400">Tap to take or choose a photo</span>
          <span className="text-[11px] text-silver-700">
            JPEG, PNG, GIF, or WEBP — up to {(maxSizeBytes / (1024 * 1024)).toFixed(0)}MB
          </span>
        </button>
      ) : (
        <div className="rounded-lg border border-silver-900/80 bg-brand-900/30 overflow-hidden">
          <div className="relative aspect-video bg-brand-950 flex items-center justify-center">
            {previewUrl ? (
              <img src={previewUrl} alt="Selected evidence" className="w-full h-full object-contain" />
            ) : (
              <ImageOff className="w-8 h-8 text-silver-700" strokeWidth={1.25} />
            )}
            {uploading && (
              <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-5 h-5 text-silver-300 animate-spin" strokeWidth={2} />
                <span className="text-xs text-silver-300">
                  Uploading{typeof progress === "number" ? ` — ${progress}%` : "..."}
                </span>
                {typeof progress === "number" && (
                  <div className="w-32 h-1 rounded-full bg-silver-800 overflow-hidden">
                    <div
                      className="h-full bg-gold-400 rounded-full transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 px-3 py-2 border-t border-silver-900/60">
            <span className="text-[11px] text-silver-500 truncate">
              {value.name} · {(value.size / 1024).toFixed(0)}KB
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {uploadError && !uploading && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-gold-400 hover:text-gold-300 hover:bg-gold-400/10 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" strokeWidth={2} />
                  Retry
                </button>
              )}
              <button
                type="button"
                onClick={openPicker}
                disabled={disabled || uploading}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-silver-400 hover:text-silver-200 hover:bg-silver-900/50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Camera className="w-3 h-3" strokeWidth={2} />
                Replace
              </button>
              <button
                type="button"
                onClick={remove}
                disabled={disabled || uploading}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-silver-500 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3 h-3" strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>
      )}

      {(localError || uploadError) && (
        <p className="text-[11px] text-red-400 mt-1.5">{localError || uploadError}</p>
      )}
    </div>
  );
}
