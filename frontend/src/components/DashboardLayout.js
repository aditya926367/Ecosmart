
import React, { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";

import {
  Leaf,
  LayoutDashboard,
  ScanLine,
  ChartNoAxesCombined,
  History,
  Target,
  Trophy,
  Award,
  Truck,
  Map,
  MapPin,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
} from "lucide-react";

const navigation = {
  user: [
    { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { label: "AI Scan", path: "/ai", icon: ScanLine },
    { label: "Analytics", path: "/analytics", icon: ChartNoAxesCombined },
    { label: "History", path: "/history", icon: History },
    { label: "Daily Goal", path: "/daily", icon: Target },
    { label: "Leaderboard", path: "/leaderboard", icon: Trophy },
    { label: "Badges", path: "/badges", icon: Award },
  ],

  driver: [
    { label: "Dashboard", path: "/driver", icon: Truck },
    { label: "Route Map", path: "/route", icon: Map },
    { label: "Hotspots", path: "/hotspots", icon: MapPin },
  ],

  admin: [
    { label: "Admin Panel", path: "/admin", icon: ShieldCheck },
  ],
};

function DashboardLayout({ title, children }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem("ecosmart_sidebar") === "true"
  );

  const [mobileOpen, setMobileOpen] = useState(false);

  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("user"));
  } catch {
    user = null;
  }

  const menuItems = navigation[user?.role] || [];

  const roleName = {
    user: "Recycler",
    driver: "Driver",
    admin: "Administrator",
  };

  const initials =
    user?.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((name) => name.charAt(0).toUpperCase())
      .join("") || "U";

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const toggleSidebar = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("ecosmart_sidebar", String(next));
  };

  const logout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");

    toast.success("Logged out successfully");

    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Mobile Overlay */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-[1100] bg-slate-950/50 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed left-0 top-0 z-[1200]
          flex h-screen flex-col
          border-r border-white/5
          bg-primary-950 text-white
          transition-all duration-300
          w-64
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
          ${collapsed ? "lg:w-20" : "lg:w-64"}
        `}
      >

        {/* Logo */}
        <div className="flex h-20 shrink-0 items-center gap-3 border-b border-white/10 px-5">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-600">
            <Leaf size={24} />
          </div>

          <div className={collapsed ? "lg:hidden" : ""}>
            <h1 className="text-xl font-bold tracking-tight">
              EcoSmart
            </h1>

            <p className="text-[10px] text-primary-300">
              Waste Management
            </p>
          </div>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setMobileOpen(false)}
            className="ml-auto text-primary-200 lg:hidden"
          >
            <X size={22} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-6">

          <p
            className={`mb-4 px-3 text-[10px] font-semibold uppercase tracking-widest text-primary-400 ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            Workspace
          </p>

          <div className="space-y-1.5">

            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  title={item.label}
                  className={({ isActive }) => `
                    flex items-center gap-3
                    rounded-xl px-3 py-3
                    text-sm font-medium
                    transition-all duration-200
                    ${collapsed ? "lg:justify-center" : ""}
                    ${
                      isActive
                        ? "bg-primary-700 text-white shadow-lg shadow-black/10"
                        : "text-primary-100/70 hover:bg-white/10 hover:text-white"
                    }
                  `}
                >
                  {({ isActive }) => (
                    <>
                      <Icon size={21} className="shrink-0" />

                      <span
                        className={`flex-1 ${
                          collapsed ? "lg:hidden" : ""
                        }`}
                      >
                        {item.label}
                      </span>

                      {isActive && (
                        <ChevronRight
                          size={15}
                          className={collapsed ? "lg:hidden" : ""}
                        />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}

          </div>
        </nav>

        {/* Profile and Logout */}
        <div className="border-t border-white/10 p-3">

          <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-3">

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-700 text-xs font-semibold text-white">
              {initials}
            </div>

            <div
              className={`min-w-0 flex-1 ${
                collapsed ? "lg:hidden" : ""
              }`}
            >
              <p className="truncate text-sm font-semibold">
                {user?.name || "EcoSmart User"}
              </p>

              <p className="mt-1 text-xs text-primary-300">
                {roleName[user?.role] || "Member"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            title="Logout"
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/10 hover:text-red-200 ${
              collapsed ? "lg:justify-center" : ""
            }`}
          >
            <LogOut size={20} className="shrink-0" />

            <span className={collapsed ? "lg:hidden" : ""}>
              Logout
            </span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div
        className={`min-h-screen transition-all duration-300 ${
          collapsed ? "lg:ml-20" : "lg:ml-64"
        }`}
      >

        {/* Header */}
        <header className="sticky top-0 z-[1000] flex h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:px-6">

          <div className="flex min-w-0 items-center gap-4">

            {/* Mobile Menu */}
            <button
              type="button"
              aria-label="Open sidebar"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu size={24} />
            </button>

            {/* Desktop Sidebar Toggle */}
            <button
              type="button"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={toggleSidebar}
              className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:block"
            >
              {collapsed ? (
                <PanelLeftOpen size={23} />
              ) : (
                <PanelLeftClose size={23} />
              )}
            </button>

            <div className="min-w-0">
              <p className="hidden text-xs text-slate-400 sm:block">
                Workspace
              </p>

              <h1 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
                {title || "Dashboard"}
              </h1>
            </div>
          </div>

          {/* Header Profile */}
          <div className="flex items-center gap-4">

            <div className="hidden items-center gap-2 rounded-full bg-primary-50 px-3 py-2 text-xs font-medium text-primary-700 sm:flex">
              <Leaf size={14} />
              Go Green
            </div>

            <div className="flex items-center gap-3 border-l border-slate-200 pl-4">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-800">
                {initials}
              </div>

              <div className="hidden md:block">
                <p className="max-w-32 truncate text-sm font-semibold text-slate-800">
                  {user?.name || "User"}
                </p>

                <p className="text-xs text-slate-500">
                  {roleName[user?.role] || "Member"}
                </p>
              </div>

            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full min-w-0 max-w-[1600px] p-4 sm:p-6 xl:p-8">
          {children}
        </main>

      </div>
    </div>
  );
}

export default DashboardLayout;
