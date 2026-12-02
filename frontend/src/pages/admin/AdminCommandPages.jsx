import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { adminApi, marketplaceApi } from "../../api/endpoints";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { formatINR, STATUS_BADGE } from "../../utils/format";

export const ADMIN_NAV = [
  { to: "/admin", label: "Revenue & Analytics", icon: LayoutDashboard, end: true },
  { to: "/admin/vendors", label: "Vendor Approvals", icon: Users },
  { to: "/admin/payouts", label: "Payout Settlements", icon: Wallet },
  { to: "/admin/settings", label: "Monetization & Webhooks", icon: Settings },
];

export function AdminOverviewPage() {
  const { data } = useQuery({ queryKey: ["admin-analytics"], queryFn: adminApi.getAnalytics });
  const kpis = data?.kpis;

  return (
    <DashboardLayout
      title="Admin Command Center"
      subtitle="Real-time GMV, platform commissions, fees, and operational health"
      navItems={ADMIN_NAV}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-md">
          <p className="text-xs font-semibold uppercase text-emerald-100">Net Platform Revenue</p>
          <p className="mt-2 font-display text-3xl font-extrabold">{formatINR(kpis?.platform_revenue)}</p>
          <p className="mt-1 text-[11px] text-emerald-100">
            Commissions + Fees + Vendor Upgrades
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Gross Merchandise Value</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">{formatINR(kpis?.gmv)}</p>
          <p className="mt-1 text-xs text-slate-400">{kpis?.paid_bookings || 0} paid bookings</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Approved / Pending Vendors</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-indigo-600">
            {kpis?.approved_vendors || 0} / {kpis?.pending_vendors || 0}
          </p>
          <p className="mt-1 text-xs text-slate-400">{kpis?.active_services || 0} live services</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">Pending Payout Queue</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-amber-600">
            {formatINR(kpis?.pending_payouts_amount)}
          </p>
          <p className="mt-1 text-xs text-slate-400">{kpis?.pending_payouts_count || 0} requests</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="font-display text-base font-bold text-slate-900 mb-4">
            GMV vs Platform Profit Trend
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.daily_trend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="gmv" name="Total GMV" fill="#6366f1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="platform_revenue" name="Platform Profit" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
          <h3 className="font-display text-base font-bold text-slate-900">Revenue Breakdown</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Booking Commissions</span>
              <span className="font-bold text-slate-900">{formatINR(kpis?.commission_revenue)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Customer Convenience Fees</span>
              <span className="font-bold text-slate-900">{formatINR(kpis?.convenience_revenue)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pro Plans & Featured Boosts</span>
              <span className="font-bold text-slate-900">{formatINR(kpis?.upgrade_revenue)}</span>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AdminVendorsPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-vendors"],
    queryFn: () => adminApi.listVendors({ page_size: 50 }),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, payload }) => adminApi.reviewVendor(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-vendors"] });
      toast.success("Vendor updated!");
    },
  });

  return (
    <DashboardLayout title="Vendor KYC & Featured Control" subtitle="Approve new vendors, toggle Featured status, and manage tiers" navItems={ADMIN_NAV}>
      <div className="space-y-4">
        {data?.results?.map((v) => (
          <div key={v.id} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-display text-base font-bold text-slate-900">{v.business_name}</h4>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_BADGE[v.verification_status]}`}>
                  {v.verification_status}
                </span>
                {v.is_featured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    <Sparkles className="h-3 w-3" /> Featured
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Owner: {v.owner_name} ({v.owner_email}) • {v.city || "Remote"} • Tier: {v.subscription_tier}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {v.verification_status !== "APPROVED" && (
                <button
                  onClick={() => reviewMutation.mutate({ id: v.id, payload: { verification_status: "APPROVED" } })}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                </button>
              )}
              {v.verification_status === "APPROVED" && (
                <button
                  onClick={() => reviewMutation.mutate({ id: v.id, payload: { verification_status: "SUSPENDED" } })}
                  className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600"
                >
                  Suspend
                </button>
              )}
              <button
                onClick={() => reviewMutation.mutate({ id: v.id, payload: { is_featured: !v.is_featured } })}
                className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800"
              >
                {v.is_featured ? "Unfeature" : "Feature Vendor"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}

export function AdminPayoutsPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-payouts"],
    queryFn: () => adminApi.listPayouts({ page_size: 50 }),
  });

  const processMutation = useMutation({
    mutationFn: ({ id, payload }) => adminApi.processPayout(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-payouts"] });
      toast.success("Payout status updated!");
    },
  });

  return (
    <DashboardLayout title="Vendor Payout Settlements" subtitle="Approve and record UTR references for vendor withdrawals" navItems={ADMIN_NAV}>
      <div className="space-y-4">
        {data?.results?.length ? (
          data.results.map((p) => (
            <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-5 flex items-center justify-between gap-4 shadow-sm">
              <div>
                <h4 className="font-display text-base font-bold text-slate-900">
                  {p.vendor_name} — {formatINR(p.amount)}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Destination: {p.payout_destination} {p.utr_reference ? `• UTR: ${p.utr_reference}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUS_BADGE[p.status]}`}>
                  {p.status}
                </span>
                {p.status === "PENDING" && (
                  <>
                    <button
                      onClick={() => {
                        const utr = window.prompt("Enter Bank/UPI UTR Reference:", "UTR" + Date.now());
                        if (utr) processMutation.mutate({ id: p.id, payload: { status: "PAID", utr_reference: utr } });
                      }}
                      className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                    >
                      Mark Paid
                    </button>
                    <button
                      onClick={() => processMutation.mutate({ id: p.id, payload: { status: "REJECTED", admin_notes: "Invalid payout details" } })}
                      className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No payout requests yet.
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { data: settings } = useQuery({ queryKey: ["platform-settings"], queryFn: marketplaceApi.getSettings });
  const { data: webhooks } = useQuery({ queryKey: ["admin-webhooks"], queryFn: adminApi.listWebhooks });
  const [form, setForm] = useState({});

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: adminApi.updateSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-settings"] });
      toast.success("Monetization settings saved live!");
    },
  });

  return (
    <DashboardLayout title="Monetization & Webhooks" subtitle="Configure platform commissions, fees, cancellation policies & inspect Razorpay logs" navItems={ADMIN_NAV}>
      <div className="grid gap-8 lg:grid-cols-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate(form);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm"
        >
          <h3 className="font-display text-base font-bold">Live Commission & Fee Rules</h3>
          <div className="grid grid-cols-2 gap-4">
            {[
              ["default_commission_percent", "Standard Commission (%)"],
              ["pro_commission_percent", "PRO Vendor Commission (%)"],
              ["convenience_fee_percent", "Customer Convenience Fee (%)"],
              ["tax_percent", "Tax / GST (%)"],
              ["free_cancellation_hours", "Free Cancellation (Hours)"],
              ["late_cancellation_refund_percent", "Late Refund (%)"],
              ["pro_plan_monthly_price", "PRO Plan Price (INR)"],
              ["featured_boost_price", "Featured Boost Price (INR)"],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="text-xs font-semibold text-slate-500">{label}</label>
                <input
                  type="number"
                  step="0.01"
                  value={form[key] ?? ""}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>
          <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">
            Save Monetization Rules
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="font-display text-base font-bold flex items-center gap-2 mb-4">
            <ShieldAlert className="h-4 w-4 text-indigo-600" /> Razorpay Webhook Audit Log
          </h3>
          {webhooks?.results?.length ? (
            <div className="space-y-3">
              {webhooks.results.map((w) => (
                <div key={w.id} className="rounded-xl bg-slate-50 p-3 text-xs flex justify-between">
                  <div>
                    <p className="font-bold text-slate-900">{w.event_type}</p>
                    <p className="font-mono text-slate-500">{w.event_id}</p>
                  </div>
                  <span className={w.signature_valid ? "font-bold text-emerald-600" : "font-bold text-rose-600"}>
                    {w.signature_valid ? "HMAC Valid" : "Invalid Sig"}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No webhook events received yet.</p>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
