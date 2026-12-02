import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  LayoutDashboard,
  Plus,
  Sparkles,
  Store,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { bookingsApi, marketplaceApi, paymentsApi, vendorApi } from "../../api/endpoints";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { formatINR, formatTime12, getApiErrorMessage, STATUS_BADGE } from "../../utils/format";

export const VENDOR_NAV = [
  { to: "/vendor", label: "Overview & Growth", icon: LayoutDashboard, end: true },
  { to: "/vendor/services", label: "My Services", icon: Briefcase },
  { to: "/vendor/calendar", label: "Availability", icon: Calendar },
  { to: "/vendor/bookings", label: "Bookings Queue", icon: Clock },
  { to: "/vendor/wallet", label: "Wallet & Payouts", icon: Wallet },
  { to: "/vendor/profile", label: "Store Profile", icon: Store },
];

export function VendorOverviewPage() {
  const queryClient = useQueryClient();
  const { data: stats } = useQuery({ queryKey: ["vendor-analytics"], queryFn: vendorApi.getAnalytics });
  const { data: profile } = useQuery({ queryKey: ["vendor-profile"], queryFn: vendorApi.getOwnProfile });
  const { data: settings } = useQuery({ queryKey: ["platform-settings"], queryFn: marketplaceApi.getSettings });

  const handleUpgrade = async (purpose) => {
    try {
      const orderResp = await paymentsApi.createVendorUpgradeOrder(purpose);
      if (orderResp.is_test_mode) {
        await paymentsApi.verifyPayment({
          razorpay_order_id: orderResp.order_id,
          simulate_success: true,
          method: "upi",
        });
        queryClient.invalidateQueries({ queryKey: ["vendor-profile"] });
        toast.success("Upgrade activated! Your profile now has priority benefits.");
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || "Upgrade failed.");
    }
  };

  const kpis = stats?.kpis;

  return (
    <DashboardLayout
      title="Vendor Studio"
      subtitle="Monitor bookings, escrow earnings, and grow with Pro Partner visibility"
      navItems={VENDOR_NAV}
    >
      {profile && profile.verification_status !== "APPROVED" && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Verification Status: {profile.verification_status}.</strong> Complete your Store Profile so an Admin can approve your listing on the public marketplace.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {[
          { label: "Available to Withdraw", val: formatINR(kpis?.available_balance), accent: "text-emerald-600" },
          { label: "Pending in Escrow", val: formatINR(kpis?.pending_balance), accent: "text-amber-600" },
          { label: "Lifetime Net Earned", val: formatINR(kpis?.total_earned), accent: "text-indigo-600" },
          { label: "Confirmed / Completed", val: `${kpis?.confirmed_bookings || 0} / ${kpis?.completed_bookings || 0}`, accent: "text-slate-900" },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase text-slate-500">{card.label}</p>
            <p className={`mt-2 font-display text-2xl font-extrabold ${card.accent}`}>{card.val}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="font-display text-base font-bold text-slate-900 mb-4">Earnings Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.daily_trend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="earnings" stroke="#4f46e5" fill="#e0e7ff" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-950 to-slate-900 p-6 text-white flex flex-col justify-between space-y-4">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-bold text-indigo-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" /> Boost Your Revenue
            </span>
            <h3 className="mt-3 font-display text-xl font-bold">
              {profile?.subscription_tier === "PRO" ? "You are a PRO Partner!" : "Upgrade to PRO Partner"}
            </h3>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
              Cut platform commission from {settings?.default_commission_percent || 10}% down to{" "}
              <strong>{settings?.pro_commission_percent || 6}%</strong> and unlock Featured homepage placement.
            </p>
          </div>

          <div className="space-y-2.5">
            {profile?.subscription_tier !== "PRO" && (
              <button
                onClick={() => handleUpgrade("VENDOR_PRO_UPGRADE")}
                className="w-full rounded-xl bg-indigo-500 py-2.5 text-xs font-bold text-white hover:bg-indigo-400 transition"
              >
                Upgrade to PRO ({formatINR(settings?.pro_plan_monthly_price || 999)}/mo)
              </button>
            )}
            {!profile?.is_featured && (
              <button
                onClick={() => handleUpgrade("VENDOR_FEATURED_BOOST")}
                className="w-full rounded-xl border border-white/20 bg-white/10 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition"
              >
                Buy Featured Boost ({formatINR(settings?.featured_boost_price || 499)})
              </button>
            )}
            {profile?.subscription_tier === "PRO" && profile?.is_featured && (
              <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400">
                <BadgeCheck className="h-4 w-4" /> All PRO & Featured perks active
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function VendorServicesPage() {
  const queryClient = useQueryClient();
  const { data: servicesData } = useQuery({ queryKey: ["vendor-services"], queryFn: vendorApi.listMyServices });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: marketplaceApi.getCategories });

  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    duration_minutes: 60,
    buffer_minutes: 15,
    service_mode: "ONLINE",
    category: "",
    image_url: "",
  });

  const createMutation = useMutation({
    mutationFn: vendorApi.createService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-services"] });
      toast.success("Service published!");
      setForm({ title: "", description: "", price: "", duration_minutes: 60, buffer_minutes: 15, service_mode: "ONLINE", category: "", image_url: "" });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not create service.")),
  });

  const deleteMutation = useMutation({
    mutationFn: vendorApi.deleteService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-services"] });
      toast.success("Service removed.");
    },
  });

  return (
    <DashboardLayout title="My Services" subtitle="Create and manage bookable service offerings" navItems={VENDOR_NAV}>
      <div className="grid gap-8 lg:grid-cols-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate({
              ...form,
              price: Number(form.price),
              duration_minutes: Number(form.duration_minutes) || 60,
              category: form.category || null,
            });
          }}
          className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 h-fit shadow-sm"
        >
          <h3 className="font-display text-base font-bold flex items-center gap-2">
            <Plus className="h-4 w-4 text-indigo-600" /> Add New Service
          </h3>
          <div>
            <label className="text-xs font-semibold text-slate-500">Service Title</label>
            <input
              required
              placeholder="e.g. 1-on-1 Consultation"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500">Description</label>
            <textarea
              required
              rows={3}
              placeholder="Describe what customers get..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500">Price (INR)</label>
              <input
                required
                min="1"
                step="0.01"
                type="number"
                placeholder="1500"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500">Duration (mins)</label>
              <input
                required
                min="5"
                max="480"
                type="number"
                placeholder="60"
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.service_mode}
              onChange={(e) => setForm({ ...form, service_mode: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="ONLINE">Online</option>
              <option value="IN_PERSON">In-Person</option>
              <option value="BOTH">Both</option>
            </select>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Default Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <input
            placeholder="Cover Image URL (optional)"
            value={form.image_url}
            onChange={(e) => setForm({ ...form, image_url: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
          >
            Publish Service
          </button>
        </form>

        <div className="lg:col-span-2 space-y-4">
          {servicesData?.results?.map((svc) => (
            <div key={svc.id} className="rounded-2xl border border-slate-200 bg-white p-5 flex items-center justify-between gap-4 shadow-sm">
              <div>
                <h4 className="font-display text-base font-bold text-slate-900">{svc.title}</h4>
                <p className="text-xs text-slate-500 mt-1 line-clamp-1">{svc.description}</p>
                <p className="text-xs font-semibold text-indigo-600 mt-2">
                  {formatINR(svc.price)} • {svc.duration_minutes} mins • {svc.service_mode}
                </p>
              </div>
              <button
                onClick={() => deleteMutation.mutate(svc.id)}
                className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function VendorCalendarPage() {
  const queryClient = useQueryClient();
  const { data: scheduleData } = useQuery({ queryKey: ["vendor-avail"], queryFn: vendorApi.getAvailability });
  const { data: exceptions = [] } = useQuery({ queryKey: ["vendor-exceptions"], queryFn: vendorApi.getExceptions });

  const [days, setDays] = useState(
    DAYS.map((name, idx) => ({
      day_of_week: idx,
      day_name: name,
      is_available: idx < 5,
      start_time: "09:00",
      end_time: "18:00",
    }))
  );
  const [blockDate, setBlockDate] = useState("");
  const [blockReason, setBlockReason] = useState("");

  useEffect(() => {
    if (scheduleData?.length) {
      setDays(
        DAYS.map((name, idx) => {
          const found = scheduleData.find((s) => s.day_of_week === idx);
          return found
            ? {
                day_of_week: idx,
                day_name: name,
                is_available: found.is_available,
                start_time: found.start_time.slice(0, 5),
                end_time: found.end_time.slice(0, 5),
              }
            : { day_of_week: idx, day_name: name, is_available: false, start_time: "09:00", end_time: "18:00" };
        })
      );
    }
  }, [scheduleData]);

  const saveSchedule = useMutation({
    mutationFn: () =>
      vendorApi.saveAvailability(
        days.filter((d) => d.is_available).map(({ day_of_week, start_time, end_time, is_available }) => ({
          day_of_week,
          start_time,
          end_time,
          is_available,
        }))
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-avail"] });
      toast.success("Weekly schedule updated!");
    },
  });

  const addBlock = useMutation({
    mutationFn: () => vendorApi.createException({ date: blockDate, is_closed: true, reason: blockReason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-exceptions"] });
      setBlockDate("");
      setBlockReason("");
      toast.success("Holiday / block date saved.");
    },
  });

  const removeBlock = useMutation({
    mutationFn: vendorApi.deleteException,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["vendor-exceptions"] }),
  });

  return (
    <DashboardLayout title="Real-Time Availability" subtitle="Set recurring weekly hours and block out holidays" navItems={VENDOR_NAV}>
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold">Weekly Working Hours</h3>
            <button
              onClick={() => saveSchedule.mutate()}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
            >
              Save Weekly Schedule
            </button>
          </div>
          <div className="space-y-3">
            {days.map((d, idx) => (
              <div key={d.day_of_week} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3">
                <label className="flex items-center gap-2.5 w-32 text-sm font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={d.is_available}
                    onChange={(e) => {
                      const copy = [...days];
                      copy[idx].is_available = e.target.checked;
                      setDays(copy);
                    }}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  {d.day_name}
                </label>
                {d.is_available ? (
                  <div className="flex items-center gap-2 text-sm">
                    <input
                      type="time"
                      value={d.start_time}
                      onChange={(e) => {
                        const copy = [...days];
                        copy[idx].start_time = e.target.value;
                        setDays(copy);
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                    <span className="text-slate-400">to</span>
                    <input
                      type="time"
                      value={d.end_time}
                      onChange={(e) => {
                        const copy = [...days];
                        copy[idx].end_time = e.target.value;
                        setDays(copy);
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                ) : (
                  <span className="text-xs font-medium text-slate-400">Unavailable</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 h-fit shadow-sm">
          <h3 className="font-display text-base font-bold">Block Specific Dates</h3>
          <input
            type="date"
            value={blockDate}
            onChange={(e) => setBlockDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Reason (e.g. Public Holiday)"
            value={blockReason}
            onChange={(e) => setBlockReason(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            disabled={!blockDate}
            onClick={() => addBlock.mutate()}
            className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            Block Date
          </button>

          <div className="pt-2 space-y-2">
            {exceptions.map((ex) => (
              <div key={ex.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                <div>
                  <p className="font-bold text-slate-800">{ex.date}</p>
                  <p className="text-slate-500">{ex.reason || "Closed"}</p>
                </div>
                <button onClick={() => removeBlock.mutate(ex.id)} className="text-rose-600 hover:underline">
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function VendorBookingsPage() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["vendor-bookings"],
    queryFn: () => bookingsApi.listBookings({ page_size: 50 }),
  });

  const completeMutation = useMutation({
    mutationFn: bookingsApi.completeBooking,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["vendor-analytics"] });
      toast.success("Booking marked completed & escrow released to Available Balance!");
    },
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }) => bookingsApi.cancelBooking(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-bookings"] });
      toast.success("Booking cancelled & customer refunded.");
    },
  });

  return (
    <DashboardLayout title="Bookings Queue" subtitle="Complete sessions to release escrow earnings" navItems={VENDOR_NAV}>
      <div className="space-y-4">
        {data?.results?.map((b) => (
          <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-500">{b.booking_reference}</span>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${STATUS_BADGE[b.status]}`}>
                  {b.status}
                </span>
              </div>
              <h4 className="mt-1 font-display text-base font-bold text-slate-900">
                {b.service_title} — <span className="text-indigo-600">{b.customer_name}</span>
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {b.booking_date} • {formatTime12(b.start_time)} – {formatTime12(b.end_time)} • Your Net Earning:{" "}
                <strong className="text-emerald-700">{formatINR(b.vendor_earning)}</strong>
              </p>
            </div>
            <div className="flex gap-2">
              {b.status === "CONFIRMED" && (
                <>
                  <button
                    onClick={() => completeMutation.mutate(b.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Complete & Release Escrow
                  </button>
                  <button
                    onClick={() => cancelMutation.mutate({ id: b.id, reason: "Cancelled by vendor" })}
                    className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}

export function VendorWalletPage() {
  const queryClient = useQueryClient();
  const { data: wallet } = useQuery({ queryKey: ["vendor-wallet"], queryFn: vendorApi.getWallet });
  const { data: payouts } = useQuery({ queryKey: ["vendor-payouts"], queryFn: vendorApi.getPayouts });
  const [amount, setAmount] = useState("");
  const [dest, setDest] = useState("");

  const requestMutation = useMutation({
    mutationFn: () => vendorApi.requestPayout({ amount, payout_destination: dest || undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-wallet"] });
      queryClient.invalidateQueries({ queryKey: ["vendor-payouts"] });
      setAmount("");
      toast.success("Payout request submitted to Admin!");
    },
    onError: (err) => toast.error(err.response?.data?.detail || "Payout request failed."),
  });

  return (
    <DashboardLayout title="Wallet & Payouts" subtitle="Withdraw your available balance via UPI or Bank Transfer" navItems={VENDOR_NAV}>
      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6">
          <p className="text-xs font-bold uppercase text-emerald-700">Available for Payout</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-emerald-700">
            {formatINR(wallet?.available_balance)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-bold uppercase text-slate-500">Pending Escrow</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-amber-600">
            {formatINR(wallet?.pending_balance)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h4 className="font-display text-sm font-bold flex items-center gap-1.5">
            <DollarSign className="h-4 w-4 text-indigo-600" /> Request Withdrawal
          </h4>
          <input
            type="number"
            placeholder="Amount (INR)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="UPI ID or Bank (uses profile default if blank)"
            value={dest}
            onChange={(e) => setDest(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            disabled={!amount}
            onClick={() => requestMutation.mutate()}
            className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            Submit Payout Request
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="font-display text-base font-bold mb-4">Ledger Transactions</h3>
          <div className="space-y-3">
            {wallet?.transactions?.map((t) => (
              <div key={t.id} className="flex justify-between border-b border-slate-100 pb-2 text-xs">
                <div>
                  <p className="font-semibold text-slate-800">{t.description}</p>
                  <p className="text-slate-400">{t.tx_type}</p>
                </div>
                <span className="font-bold text-slate-900">{formatINR(t.amount)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="font-display text-base font-bold mb-4">Payout Requests</h3>
          <div className="space-y-3">
            {payouts?.results?.map((p) => (
              <div key={p.id} className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs">
                <div>
                  <p className="font-bold text-slate-900">{formatINR(p.amount)}</p>
                  <p className="text-slate-500">{p.payout_destination}</p>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 font-bold ${STATUS_BADGE[p.status]}`}>
                  {p.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function VendorProfilePage() {
  const queryClient = useQueryClient();
  const { data: profile } = useQuery({ queryKey: ["vendor-profile"], queryFn: vendorApi.getOwnProfile });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: marketplaceApi.getCategories });
  const [form, setForm] = useState({});

  useEffect(() => {
    if (profile) setForm(profile);
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: vendorApi.updateOwnProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-profile"] });
      toast.success("Store profile saved!");
    },
  });

  return (
    <DashboardLayout title="Store Profile & KYC" subtitle="Customize your public storefront and payout destination" navItems={VENDOR_NAV}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateMutation.mutate({
            business_name: form.business_name,
            tagline: form.tagline,
            bio: form.bio,
            category: form.category,
            city: form.city,
            payout_upi_or_bank: form.payout_upi_or_bank,
            cover_image_url: form.cover_image_url,
          });
        }}
        className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm"
      >
        <input
          placeholder="Business Name"
          value={form.business_name || ""}
          onChange={(e) => setForm({ ...form, business_name: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
        />
        <input
          placeholder="Tagline"
          value={form.tagline || ""}
          onChange={(e) => setForm({ ...form, tagline: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
        />
        <textarea
          rows={4}
          placeholder="Bio & Credentials"
          value={form.bio || ""}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
        />
        <div className="grid grid-cols-2 gap-4">
          <select
            value={form.category || ""}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          >
            <option value="">Select Category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input
            placeholder="City"
            value={form.city || ""}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
        </div>
        <input
          placeholder="Payout UPI ID or Bank Account"
          value={form.payout_upi_or_bank || ""}
          onChange={(e) => setForm({ ...form, payout_upi_or_bank: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
        />
        <input
          placeholder="Cover Banner Image URL"
          value={form.cover_image_url || ""}
          onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
        />
        <button type="submit" className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white">
          Save Profile Changes
        </button>
      </form>
    </DashboardLayout>
  );
}
