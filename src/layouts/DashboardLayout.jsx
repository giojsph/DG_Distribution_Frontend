import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import {
  LayoutDashboard,
  Users,
  PackageSearch,
  Warehouse,
  Store,
  BadgePercent,
  Route as RouteIcon,
  ArrowLeftRight,
  FileBarChart,
  MapPinned,
  TrendingUp,
  Settings,
  LogOut,
  Search,
  Bell,
  Plus,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  RefreshCw,
} from "lucide-react";
import clsx from "clsx";
import ThemeToggle from "../components/ThemeToggle";

const NAV_ITEMS = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/users", label: "Users & Roles", icon: Users },
  {
    path: "/products",
    label: "Products & SKU",
    icon: PackageSearch,
    children: [
      { path: "/products/brands", label: "Brand Management" },
      { path: "/products/models", label: "Model Management" },
      { path: "/products", label: "Product Management", end: true },
    ],
  },
  { path: "/inventory", label: "Inventory", icon: Warehouse },
  { path: "/customers", label: "Customers", icon: Store },
  { path: "/promos", label: "Promo Codes", icon: BadgePercent },
  { path: "/store-visitations", label: "Store Visitations", icon: RouteIcon },
  { path: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { path: "/reports", label: "Reports", icon: FileBarChart },
  { path: "/tracking", label: "Agent Tracking", icon: MapPinned },
  { path: "/analytics", label: "Analytics", icon: TrendingUp },
];

const BOTTOM_ITEMS = [
  { path: "/settings", label: "Settings", icon: Settings },
];

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { user, logout: doLogout } = useAuth();

  // Flatten parent + children so the breadcrumb can pick the deepest match
  // (child route label wins over its parent group).
  const flatNav = [
    ...NAV_ITEMS.flatMap((i) => (i.children ? [i, ...i.children] : [i])),
    ...BOTTOM_ITEMS,
  ];
  const currentPage = [...flatNav]
    .sort((a, b) => b.path.length - a.path.length)
    .find((i) => location.pathname === i.path || location.pathname.startsWith(i.path + "/"));

  const displayName = user?.name || user?.email?.split("@")[0] || "User";
  const displayRole = user?.role || "—";
  const initials = (displayName.split(" ").map((p) => p[0]).join("") || "U")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex h-svh overflow-hidden bg-brand-900">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={clsx(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-brand-800 border-r border-silver-900/60",
          "transition-transform duration-200 ease-out",
          "lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="flex h-16 items-center gap-3 px-5 border-b border-silver-900/60">
          <div className="w-8 h-8 rounded-lg bg-gold-400 flex items-center justify-center shrink-0">
            <span className="text-on-gold font-bold text-sm tracking-tight">
              DG
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-silver-200 font-semibold text-sm leading-tight tracking-tight truncate">
              DG Distribution
            </p>
            <p className="text-silver-600 text-[10px] tracking-wider uppercase">
              Management
            </p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto lg:hidden p-1 text-silver-600 hover:text-silver-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
          {NAV_ITEMS.map((item) =>
            item.children ? (
              <SidebarGroup
                key={item.path}
                item={item}
                onNavigate={() => setSidebarOpen(false)}
              />
            ) : (
              <SidebarLink
                key={item.path}
                item={item}
                onNavigate={() => setSidebarOpen(false)}
              />
            )
          )}
        </nav>

        {/* Bottom section */}
        <div className="border-t border-silver-900/60 px-3 py-3 space-y-0.5">
          {BOTTOM_ITEMS.map((item) => (
            <SidebarLink
              key={item.path}
              item={item}
              onNavigate={() => setSidebarOpen(false)}
            />
          ))}
          <button
            onClick={doLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-silver-500 hover:text-red-400 hover:bg-red-400/5 transition-colors duration-100"
          >
            <LogOut className="w-[18px] h-[18px] shrink-0 text-silver-600" strokeWidth={1.5} />
            Logout
          </button>
        </div>

        {/* User card */}
        <div className="border-t border-silver-900/60 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center shrink-0 ring-1 ring-silver-800">
              <span className="text-silver-300 text-xs font-semibold">{initials}</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm text-silver-300 font-medium truncate">
                {displayName}
              </p>
              <p className="text-[11px] text-silver-600 truncate">{displayRole}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex h-16 items-center gap-4 px-4 lg:px-6 border-b border-silver-900/60 bg-brand-800/50 backdrop-blur-sm shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-1.5 -ml-1 text-silver-500 hover:text-silver-300"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Breadcrumb / page title */}
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-silver-600 text-sm hidden sm:inline">
              Home
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-silver-700 hidden sm:block shrink-0" />
            <h1 className="text-silver-200 text-sm font-semibold truncate">
              {currentPage?.label || "Dashboard"}
            </h1>
          </div>

          {/* Search */}
          <div className="hidden md:flex items-center flex-1 max-w-xs ml-auto">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-silver-600" />
              <input
                type="text"
                placeholder="Search..."
                className="w-full bg-brand-900/60 border border-silver-900/80 rounded-lg pl-9 pr-4 py-1.5 text-sm text-silver-300 placeholder:text-silver-700 focus:outline-none focus:border-silver-700 transition-colors"
              />
            </div>
          </div>

          {/* Header actions */}
          <div className="flex items-center gap-1.5 ml-auto md:ml-0">
            <ThemeToggle />

            <button className="relative p-2 text-silver-500 hover:text-silver-300 hover:bg-silver-900/40 rounded-lg transition-colors">
              <Bell className="w-[18px] h-[18px]" strokeWidth={1.5} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-gold-400 ring-2 ring-brand-800" />
            </button>

            <button className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-gold-400 hover:bg-gold-300 text-on-gold rounded-lg text-xs font-semibold transition-colors">
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
              Quick Action
            </button>

            {/* Sync indicator */}
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 text-[11px] text-silver-600">
              <RefreshCw className="w-3 h-3" />
              <span>Synced 2m ago</span>
            </div>

            {/* Profile */}
            <div className="flex items-center gap-2.5 pl-2.5 ml-1.5 border-l border-silver-900/60">
              <div className="w-7 h-7 rounded-full bg-brand-600 flex items-center justify-center ring-1 ring-silver-800">
                <span className="text-silver-300 text-[10px] font-semibold">
                  {initials}
                </span>
              </div>
              <div className="hidden lg:block">
                <p className="text-xs text-silver-300 font-medium leading-tight">
                  {displayName}
                </p>
                <p className="text-[10px] text-silver-600 leading-tight">
                  {displayRole}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 lg:px-6 py-2.5 border-t border-silver-900/60 text-[11px] text-silver-700 shrink-0">
          <div className="flex items-center gap-3">
            <span>&copy; {new Date().getFullYear()} DG Distribution</span>
            <span className="text-silver-800">|</span>
            <span>v1.0.0</span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 text-[10px] font-medium">
              Development
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span>Last sync: Apr 12, 2026 — 14:32</span>
            <span className="text-silver-800">|</span>
            <a
              href="#"
              className="text-silver-600 hover:text-silver-400 transition-colors"
            >
              Support
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}

/**
 * Expandable nav group. Auto-expands when the current route is under the
 * group's base path, and flips on user click. The height animation uses
 * the `grid-template-rows: 0fr → 1fr` trick — it transitions cleanly
 * without JS measurements and collapses to true zero.
 */
function SidebarGroup({ item, onNavigate }) {
  const location = useLocation();
  const Icon = item.icon;
  const isRouteActive =
    location.pathname === item.path ||
    location.pathname.startsWith(item.path + "/");

  const [open, setOpen] = useState(isRouteActive);
  // Keep open when navigating into the section; don't auto-collapse when
  // leaving — that matches how sidebars in real admin apps feel.
  useEffect(() => {
    if (isRouteActive) setOpen(true);
  }, [isRouteActive]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={clsx(
          "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-100",
          isRouteActive
            ? "text-gold-400"
            : "text-silver-500 hover:text-silver-300 hover:bg-silver-900/40"
        )}
      >
        <Icon
          className={clsx(
            "w-[18px] h-[18px] shrink-0",
            isRouteActive ? "text-gold-400" : "text-silver-600"
          )}
          strokeWidth={isRouteActive ? 2 : 1.5}
        />
        <span className="flex-1 text-left">{item.label}</span>
        <ChevronDown
          className={clsx(
            "w-3.5 h-3.5 shrink-0 transition-transform duration-300 ease-in-out",
            isRouteActive ? "text-gold-400/80" : "text-silver-600",
            open ? "rotate-0" : "-rotate-90"
          )}
          strokeWidth={2}
        />
      </button>

      {/* Collapsible region — grid trick gives a true 0-height collapse */}
      <div
        className={clsx(
          "grid transition-all duration-300 ease-in-out",
          open ? "grid-rows-[1fr] opacity-100 mt-0.5" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="overflow-hidden">
          <div className="ml-4 pl-3 py-0.5 border-l border-silver-900/60 space-y-0.5">
            {item.children.map((child) => (
              <NavLink
                key={child.path}
                to={child.path}
                end={child.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  clsx(
                    "block px-3 py-1.5 rounded-md text-[13px] font-medium transition-colors duration-100",
                    isActive
                      ? "bg-gold-400/10 text-gold-400"
                      : "text-silver-500 hover:text-silver-200 hover:bg-silver-900/40"
                  )
                }
              >
                {child.label}
              </NavLink>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SidebarLink({ item, onNavigate }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      onClick={onNavigate}
      className={({ isActive }) =>
        clsx(
          "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-100",
          isActive
            ? "bg-gold-400/10 text-gold-400"
            : "text-silver-500 hover:text-silver-300 hover:bg-silver-900/40"
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={clsx(
              "w-[18px] h-[18px] shrink-0",
              isActive ? "text-gold-400" : "text-silver-600"
            )}
            strokeWidth={isActive ? 2 : 1.5}
          />
          {item.label}
          {isActive && (
            <div className="ml-auto w-1.5 h-1.5 rounded-full bg-gold-400" />
          )}
        </>
      )}
    </NavLink>
  );
}
