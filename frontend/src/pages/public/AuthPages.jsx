import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CalendarCheck2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { authApi } from "../../api/endpoints";
import { useAuthStore } from "../../store/authStore";

export function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submitLogin = async (loginEmail, loginPassword) => {
    setLoading(true);
    try {
      const data = await authApi.login({ email: loginEmail, password: loginPassword });
      setAuth(data);
      toast.success(`Welcome back, ${data.user.full_name}!`);
      if (data.user.role === "ADMIN") navigate("/admin");
      else if (data.user.role === "VENDOR") navigate("/vendor");
      else navigate("/customer");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-situation-auth">
      <div className="hidden lg:flex flex-col justify-between bg-slate-950 p-12 text-white">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600">
            <CalendarCheck2 className="h-5 w-5" />
          </div>
          <span className="font-display text-xl font-extrabold">BookifyPro</span>
        </Link>
        <div>
          <h2 className="font-display text-4xl font-extrabold leading-tight">
            One platform for bookings, real-time calendars, and instant Razorpay payouts.
          </h2>
          <p className="mt-4 text-slate-400">
            Sign in as a Customer, Vendor, or Admin using your credentials or try a 1-click demo account.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-400" /> Protected with JWT + HMAC Webhooks
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900">Sign In</h1>
            <p className="mt-1 text-sm text-slate-500">Access your BookifyPro workspace</p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitLogin(email, password);
            }}
            className="space-y-4"
          >
            <div>
              <label className="text-xs font-semibold uppercase text-slate-500">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase text-slate-500">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                placeholder="••••••••"
              />
            </div>
            <button
              disabled={loading}
              type="submit"
              className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="border-t border-slate-100 pt-5">
            <p className="text-xs font-semibold uppercase text-slate-400 mb-2.5">
              Quick Demo Logins
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => submitLogin("customer@bookifypro.com", "Customer@123")}
                className="rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Customer
              </button>
              <button
                onClick={() => submitLogin("vendor@bookifypro.com", "Vendor@123")}
                className="rounded-xl border border-indigo-200 bg-indigo-50/50 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
              >
                Vendor
              </button>
              <button
                onClick={() => submitLogin("admin@bookifypro.com", "Admin@12345")}
                className="rounded-xl border border-emerald-200 bg-emerald-50/50 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                Admin
              </button>
            </div>
          </div>

          <p className="text-center text-sm text-slate-500">
            New here?{" "}
            <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [role, setRole] = useState(
    searchParams.get("role") === "VENDOR" ? "VENDOR" : "CUSTOMER"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await authApi.register({
        full_name: fullName,
        email,
        phone,
        password,
        role,
        business_name: role === "VENDOR" ? businessName : "",
      });
      setAuth(data);
      toast.success("Account created successfully!");
      navigate(role === "VENDOR" ? "/vendor" : "/customer");
    } catch (err) {
      const msg =
        err.response?.data?.email?.[0] ||
        err.response?.data?.business_name?.[0] ||
        err.response?.data?.detail ||
        "Registration failed.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-situation-auth p-6">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2 font-display text-xl font-extrabold">
            <CalendarCheck2 className="h-6 w-6 text-indigo-600" /> BookifyPro
          </Link>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-slate-900">
            Create your account
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          {[
            { id: "CUSTOMER", label: "Book Services" },
            { id: "VENDOR", label: "Sell as Vendor" },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRole(r.id)}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                role === r.id ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
          {role === "VENDOR" && (
            <input
              type="text"
              required
              placeholder="Business / Studio Name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          )}
          <input
            type="email"
            required
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
          <input
            type="tel"
            placeholder="Phone Number (e.g. +91 98...)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Password (min 8 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
          <button
            disabled={loading}
            type="submit"
            className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? "Creating account..." : role === "VENDOR" ? "Launch Vendor Studio" : "Create Account"}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
