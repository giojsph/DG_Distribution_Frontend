import { Sun, Moon } from "lucide-react";
import clsx from "clsx";
import useTheme from "../hooks/useTheme";

/**
 * Sun / moon theme toggle. Drops into any header — same visual weight as
 * the bell/notification button. Icon shows the *current* mode (sun in
 * light, moon in dark) so the user sees what they have rather than what
 * they'd switch to; tooltip clarifies the action.
 */
export default function ThemeToggle({ className }) {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";
  const Icon = isDark ? Moon : Sun;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
      className={clsx(
        "relative p-2 rounded-lg transition-colors",
        "text-silver-500 hover:text-silver-300 hover:bg-silver-900/40",
        className
      )}
    >
      <Icon className="w-[18px] h-[18px]" strokeWidth={1.5} />
    </button>
  );
}
