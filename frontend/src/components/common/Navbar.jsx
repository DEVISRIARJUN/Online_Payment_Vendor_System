import { Link, useNavigate } from "react-router-dom";
import { CalendarCheck2, LayoutDashboard, LogOut, Menu, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { useAuthStore } from "../../store/authStore";
import { authApi } from "../../api/endpoints";

export function Navbar() {
  const { user, refreshToken, logout } = useAuthStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const dashboardPath =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "VENDOR"
      ? "/vendor"
      : "/customer";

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
    <header className="sticky top-0 z-40 border-b border-slate-200/80 glass-nav">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl btn-primary-grad text-white shadow-md shadow-indigo-500/30 transition group-hover:scale-105">
            <CalendarCheck2 className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
              Bookify<span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">Pro</span>
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          <Link to="/explore" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition">
            Explore Services
          </Link>
          <Link to="/vendors" className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition">
            Top Vendors
          </Link>
          {!user && (
            <Link
              to="/register?role=VENDOR"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 transition"
            >
              <Sparkles className="h-4 w-4" />
              Become a Vendor
            </Link>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition shadow-sm"
              >
                <LayoutDashboard className="h-4 w-4" />
                {user.role === "ADMIN"
                  ? "Admin Command"
                  : user.role === "VENDOR"
                  ? "Vendor Studio"
                  : "My Bookings"}
              </Link>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-xl btn-primary-grad px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button className="md:hidden rounded-lg p-2 text-slate-600" onClick={() => setOpen(!open)}>
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 space-y-3 md:hidden">
          <Link to="/explore" onClick={() => setOpen(false)} className="block text-sm font-medium text-slate-700">
            Explore Services
          </Link>
          <Link to="/vendors" onClick={() => setOpen(false)} className="block text-sm font-medium text-slate-700">
            Top Vendors
          </Link>
          {user ? (
            <div className="flex items-center gap-2 pt-2">
              <Link
                to={dashboardPath}
                onClick={() => setOpen(false)}
                className="flex-1 rounded-xl bg-slate-900 px-4 py-2 text-center text-sm font-semibold text-white"
              >
                Open Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-center text-sm font-semibold text-slate-700"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-xl bg-indigo-600 px-4 py-2 text-center text-sm font-semibold text-white"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
