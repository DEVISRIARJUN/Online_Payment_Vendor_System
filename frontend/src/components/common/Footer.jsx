import { CalendarCheck2, ShieldCheck, Lock } from "lucide-react";
import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="col-span-2 space-y-3">
            <div className="flex items-center gap-2.5 text-white">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
                <CalendarCheck2 className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-bold">BookifyPro</span>
            </div>
            <p className="max-w-md text-sm text-slate-400 leading-relaxed">
              The all-in-one multi-vendor service marketplace. Discover vetted specialists, book real-time slots, and pay securely with escrow protection.
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Verified Vendors
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-indigo-400" /> Razorpay HMAC Secured
              </span>
            </div>
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold text-white">Marketplace</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><Link to="/explore" className="hover:text-white">Browse Services</Link></li>
              <li><Link to="/vendors" className="hover:text-white">Verified Vendors</Link></li>
              <li><Link to="/register?role=VENDOR" className="hover:text-white">Sell Your Services</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold text-white">Portals</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><Link to="/login" className="hover:text-white">Customer Sign In</Link></li>
              <li><Link to="/login" className="hover:text-white">Vendor Studio</Link></li>
              <li><Link to="/login" className="hover:text-white">Admin Command</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-slate-800 pt-6 text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2">
          <p>© {new Date().getFullYear()} BookifyPro Marketplace Platform. All rights reserved.</p>
          <p>Powered by Django REST, React, PostgreSQL, Celery & Razorpay</p>
        </div>
      </div>
    </footer>
  );
}
