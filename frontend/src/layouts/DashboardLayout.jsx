import { Link, NavLink, useNavigate } from "react-router-dom";
import { CalendarCheck2, Home, LogOut } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { authApi } from "../api/endpoints";

const ROLE_THEMES = {
  CUSTOMER: {
    bar: "from-sky-500 via-indigo-600 to-violet-600",
    active: "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20",
    badge: "bg-sky-100 text-sky-800",
    canvas: "bg-situation-customer",
  },
  VENDOR: {
    bar: "from-emerald-500 via-teal-600 to-cyan-600",
    active: "bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-md shadow-emerald-500/20",
    badge: "bg-emerald-100 text-emerald-800",
    canvas: "bg-situation-vendor",
  },
  ADMIN: {
    bar: "from-violet-600 via-fuchsia-600 to-rose-500",
    active: "bg-gradient-to-r from-violet-600 to-rose-600 text-white shadow-md shadow-rose-500/20",
    badge: "bg-violet-100 text-violet-800",
    canvas: "bg-situation-admin",
  },
};

export function DashboardLayout({ title, subtitle, navItems, children }) {
  const { user, refreshToken, logout } = useAuthStore();
  const navigate = useNavigate();
  const theme = ROLE_THEMES[user?.role] || ROLE_THEMES.CUSTOMER;

  const handleLogout = async () => {
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch {
      // ignore
    }
    logout();
    navigate("/");
  };

  return (
    <div className={`min-h-screen ${theme.canvas} flex flex-col lg:flex-row`}>
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200/80 bg-white/90 backdrop-blur-md flex flex-col">
        <div className={`h-1.5 w-full bg-gradient-to-r ${theme.bar}`} />
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg btn-primary-grad text-white shadow-sm">
              <CalendarCheck2 className="h-4 w-4" />
            </div>
            <span className="font-display text-base font-extrabold text-slate-900">
              Bookify<span className="text-indigo-600">Pro</span>
            </span>
          </Link>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${theme.badge}`}>
            {user?.role}
          </span>
        </div>

        <nav className="flex-1 p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap transition ${
                    isActive
                      ? theme.active
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="hidden lg:block border-t border-slate-100 p-4 space-y-3">
          <div className="px-2">
            <p className="text-sm font-semibold text-slate-900 truncate">{user?.full_name}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
          <div className="flex gap-2">
            <Link
              to="/"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Home className="h-3.5 w-3.5" /> Storefront
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">
        <div className={`mb-6 rounded-2xl bg-gradient-to-r ${theme.bar} p-6 text-white shadow-lg`}>
          <h1 className="font-display text-2xl font-extrabold">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-white/85">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}
