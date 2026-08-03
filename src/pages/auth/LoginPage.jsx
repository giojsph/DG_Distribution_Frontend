import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import clsx from "clsx";
import { login } from "../../services/auth";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError("");
    setIsSubmitting(true);

    try {
      await login(email, password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.response?.data?.error ||
        (err.response?.status === 401
          ? "Invalid email or password."
          : "Unable to connect. Please try again.");
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-svh bg-brand-900 animate-fade-in">
      {/* Left branding panel — desktop only */}
      <div className="hidden lg:flex lg:w-[45%] xl:w-[50%] relative flex-col justify-between bg-brand-800 border-r border-silver-900/60 animate-slide-left delay-panel">
        {/* Subtle grid texture */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />

        <div className="relative z-10 flex flex-col justify-between h-full px-12 xl:px-16 py-12">
          {/* Top — brand mark */}
          <div className="animate-fade-in-up stagger-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gold-400 flex items-center justify-center">
                <span className="text-on-gold font-bold text-lg tracking-tight">
                  DG
                </span>
              </div>
              <div>
                <p className="text-silver-200 font-semibold text-lg leading-tight tracking-tight">
                  DG Distribution
                </p>
                <p className="text-silver-500 text-xs tracking-wide uppercase mt-0.5">
                  Management System
                </p>
              </div>
            </div>
          </div>

          {/* Center — value statement */}
          <div className="max-w-md animate-fade-in-up stagger-3">
            <h1 className="text-[2.5rem] xl:text-5xl font-bold text-silver-200 leading-[1.1] tracking-tight">
              Operations,{" "}
              <span className="text-gold-400">streamlined.</span>
            </h1>
            <p className="mt-5 text-silver-400 text-base leading-relaxed max-w-sm">
              Manage inventory, track deliveries, coordinate field agents, and
              generate reports — all from one platform.
            </p>
          </div>

          {/* Bottom — stats or trust indicators */}
          <div className="flex gap-10 animate-fade-in-up stagger-5">
            {[
              { value: "Real-time", label: "Inventory sync" },
              { value: "Multi-role", label: "Access control" },
              { value: "Full audit", label: "Transaction logs" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-gold-400 text-sm font-semibold tracking-wide">
                  {stat.value}
                </p>
                <p className="text-silver-600 text-xs mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right side — login form */}
      <div className="flex-1 flex flex-col animate-slide-right delay-form">
        {/* Mobile brand header */}
        <div className="lg:hidden px-6 pt-8 pb-2 animate-fade-in-up stagger-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-gold-400 flex items-center justify-center">
              <span className="text-on-gold font-bold text-sm tracking-tight">
                DG
              </span>
            </div>
            <p className="text-silver-200 font-semibold text-base tracking-tight">
              DG Distribution
            </p>
          </div>
        </div>

        {/* Form centered area */}
        <div className="flex-1 flex items-center justify-center px-6 sm:px-10 py-12">
          <div className="w-full max-w-[400px]">
            {/* Header */}
            <div className="mb-8 animate-fade-in-up stagger-1">
              <h2 className="text-2xl font-semibold text-silver-200 tracking-tight">
                Sign in
              </h2>
              <p className="mt-2 text-silver-500 text-sm">
                Enter your credentials to access the dashboard.
              </p>
            </div>

            {/* Error message */}
            {error && (
              <div className="mb-5 px-4 py-3 rounded-lg border border-red-500/20 bg-red-500/[0.06] text-sm text-red-400">
                {error}
              </div>
            )}

            {/* Form card */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <div className="animate-fade-in-up stagger-2">
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-silver-300 mb-1.5"
                >
                  Email address
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                    <Mail className="h-4 w-4 text-silver-600" />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className={clsx(
                      "block w-full rounded-lg border bg-brand-800 pl-10 pr-4 py-2.5",
                      "text-sm text-silver-200 placeholder:text-silver-700",
                      "border-silver-800/70",
                      "transition-colors duration-150",
                      "hover:border-silver-700",
                      "focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30"
                    )}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="animate-fade-in-up stagger-3">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-silver-300 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                    <Lock className="h-4 w-4 text-silver-600" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={clsx(
                      "block w-full rounded-lg border bg-brand-800 pl-10 pr-11 py-2.5",
                      "text-sm text-silver-200 placeholder:text-silver-700",
                      "border-silver-800/70",
                      "transition-colors duration-150",
                      "hover:border-silver-700",
                      "focus:outline-none focus:border-gold-500/60 focus:ring-1 focus:ring-gold-500/30"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-silver-600 hover:text-silver-400 transition-colors"
                    tabIndex={-1}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember me + Forgot password */}
              <div className="flex items-center justify-between pt-0.5 animate-fade-in-up stagger-4">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div
                    className={clsx(
                      "w-4 h-4 rounded border flex items-center justify-center transition-colors",
                      "border-silver-700 bg-brand-800",
                      "peer-checked:bg-gold-500 peer-checked:border-gold-500",
                      "peer-focus-visible:ring-2 peer-focus-visible:ring-gold-500/30"
                    )}
                  >
                    {rememberMe && (
                      <svg
                        className="w-2.5 h-2.5 text-on-gold"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={3}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </div>
                  <span className="text-sm text-silver-500 group-hover:text-silver-400 transition-colors select-none">
                    Remember me
                  </span>
                </label>

                <a
                  href="#"
                  className="text-sm text-gold-400 hover:text-gold-300 transition-colors"
                >
                  Forgot password?
                </a>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isSubmitting}
                className={clsx(
                  "w-full rounded-lg py-2.5 text-sm font-semibold transition-all duration-150 animate-fade-in-up stagger-5",
                  "bg-gold-400 text-on-gold",
                  "hover:bg-gold-300",
                  "active:scale-[0.98]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-900",
                  "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100"
                )}
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-2">
                    <svg
                      className="animate-spin h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    Signing in...
                  </span>
                ) : (
                  "Sign in"
                )}
              </button>
            </form>

            {/* Divider + secure access note */}
            <div className="mt-8 pt-6 border-t border-silver-900/60 animate-fade-in-up stagger-6">
              <p className="text-xs text-silver-600 text-center leading-relaxed">
                This is a secured system. Unauthorized access is prohibited.
                <br />
                Contact your administrator if you need access.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-5 text-center lg:text-right lg:pr-10">
          <p className="text-xs text-silver-700">
            &copy; {new Date().getFullYear()} DG Distribution. All rights
            reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
