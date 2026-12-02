import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  CreditCard,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Zap,
} from "lucide-react";
import { marketplaceApi } from "../../api/endpoints";
import { ServiceCard } from "../../components/marketplace/ServiceCard";
import { BookingCheckoutModal } from "../../components/booking/BookingCheckoutModal";
import { Navbar } from "../../components/common/Navbar";
import { Footer } from "../../components/common/Footer";

const CATEGORY_GRADIENTS = [
  "from-indigo-500 to-violet-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-500",
  "from-sky-500 to-indigo-600",
  "from-rose-500 to-pink-600",
  "from-violet-500 to-fuchsia-600",
];

export function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeService, setActiveService] = useState(null);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: marketplaceApi.getCategories,
  });

  const { data: servicesData, isLoading } = useQuery({
    queryKey: ["featured-services"],
    queryFn: () => marketplaceApi.getServices({ page_size: 6 }),
  });

  const { data: vendorsData } = useQuery({
    queryKey: ["top-vendors"],
    queryFn: () => marketplaceApi.getVendors({ page_size: 4 }),
  });

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/explore?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-situation-home">
      <Navbar />

      {/* Aurora Hero Section */}
      <section className="relative overflow-hidden hero-aurora text-white">
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-white/10 px-4 py-1.5 text-xs font-semibold text-indigo-200 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Live Slot Calendar • Verified Experts • Razorpay Escrow Protection
            </span>
            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.12]">
              Find the right specialist.{" "}
              <span className="bg-gradient-to-r from-teal-300 via-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">
                Book your slot in 3 clicks.
              </span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed">
              Browse verified UI/UX designers, startup advisors, physiotherapists, and interior studios. See real-time open slots, lock your time, and pay securely.
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-9 flex flex-col sm:flex-row items-stretch gap-2 rounded-2xl bg-white/95 p-2 shadow-2xl shadow-indigo-950/60 ring-1 ring-white/40 backdrop-blur"
            >
              <div className="flex flex-1 items-center gap-3 px-3.5">
                <Search className="h-5 w-5 text-indigo-500 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="What do you want to book? (e.g. UI/UX audit, Physio, Tax)..."
                  className="w-full bg-transparent py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl btn-primary-grad px-7 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition"
              >
                Find Available Slots
              </button>
            </form>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1">
                <BadgeCheck className="h-4 w-4 text-teal-400" /> KYC-Verified Vendors
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1">
                <Calendar className="h-4 w-4 text-indigo-300" /> Zero Double-Bookings
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1">
                <ShieldCheck className="h-4 w-4 text-amber-300" /> Instant Refund Protection
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Effortless Booking Strip */}
      <section className="relative z-10 mx-auto -mt-8 w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 sm:grid-cols-3 shadow-xl shadow-slate-200/60">
          {[
            {
              step: "01",
              title: "Choose a Service",
              desc: "Compare verified pros, ratings, and upfront pricing.",
              icon: Search,
              color: "bg-indigo-50 text-indigo-600",
            },
            {
              step: "02",
              title: "Pick a Real-Time Slot",
              desc: "See exact open times & lock your slot for 10 mins.",
              icon: Zap,
              color: "bg-teal-50 text-teal-600",
            },
            {
              step: "03",
              title: "Pay Safely with Escrow",
              desc: "UPI, Cards & NetBanking with clear refund rules.",
              icon: CheckCircle2,
              color: "bg-amber-50 text-amber-600",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="flex items-start gap-3.5 rounded-2xl p-2">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${item.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Step {item.step}
                  </p>
                  <h3 className="font-display text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Categories Strip */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              Browse by Specialty
            </h2>
            <p className="text-sm text-slate-500">Pick a category to jump straight to open slots</p>
          </div>
          <Link to="/explore" className="text-sm font-semibold text-indigo-600 hover:text-violet-700 inline-flex items-center gap-1">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              to={`/explore?category=${cat.slug}`}
              className="group rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/10"
            >
              <div
                className={`h-10 w-10 rounded-xl bg-gradient-to-br ${
                  CATEGORY_GRADIENTS[idx % CATEGORY_GRADIENTS.length]
                } text-white flex items-center justify-center font-display font-bold text-xs shadow-sm transition group-hover:scale-105`}
              >
                {cat.name.slice(0, 2).toUpperCase()}
              </div>
              <h3 className="mt-3 font-display text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition">
                {cat.name}
              </h3>
              <p className="mt-1 text-xs text-slate-500 line-clamp-2">{cat.description}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Services */}
      <section className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              Popular Bookable Services
            </h2>
            <p className="text-sm text-slate-500">Click any service to pick an instant time slot</p>
          </div>
          <Link to="/explore" className="text-sm font-semibold text-indigo-600 hover:text-violet-700">
            Explore marketplace →
          </Link>
        </div>

        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 animate-pulse rounded-3xl bg-slate-200" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {servicesData?.results?.map((svc) => (
              <ServiceCard key={svc.id} service={svc} onBook={setActiveService} />
            ))}
          </div>
        )}
      </section>

      {/* Top Vendors */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-extrabold text-slate-900 mb-6">
          Top-Rated Verified Vendors
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {vendorsData?.results?.map((v) => (
            <Link
              key={v.id}
              to={`/vendors/${v.slug}`}
              className="group rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-500/10"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-[11px] font-bold text-indigo-700">
                  {v.category_name || "Specialist"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {Number(v.rating_avg).toFixed(1)}
                </span>
              </div>
              <h3 className="mt-3.5 font-display text-base font-bold text-slate-900 group-hover:text-indigo-700 transition">
                {v.business_name}
              </h3>
              <p className="mt-1 text-xs text-slate-500 line-clamp-2">{v.tagline}</p>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                <span>{v.city || "Remote"}</span>
                {v.subscription_tier === "PRO" && (
                  <span className="font-bold text-teal-600 inline-flex items-center gap-1">
                    <BadgeCheck className="h-3.5 w-3.5" /> PRO Partner
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Monetize / Vendor CTA */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl hero-aurora p-8 sm:p-12 text-white shadow-2xl">
          <div className="relative grid gap-8 lg:grid-cols-2 items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1 text-xs font-bold text-teal-300">
                <TrendingUp className="h-3.5 w-3.5" /> For Service Professionals & Agencies
              </span>
              <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight">
                Turn your expertise into automated bookings & Razorpay payouts.
              </h2>
              <p className="mt-3 text-slate-300 text-sm sm:text-base leading-relaxed">
                Publish your services in 2 minutes, sync your weekly schedule, accept UPI & Cards, and withdraw earnings directly to your bank or UPI.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row lg:justify-end gap-3">
              <Link
                to="/register?role=VENDOR"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-indigo-700 shadow-lg hover:bg-indigo-50 transition"
              >
                <CreditCard className="h-4 w-4" /> Start Selling Today
              </Link>
              <Link
                to="/explore"
                className="inline-flex items-center justify-center rounded-2xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white hover:bg-white/20 transition"
              >
                Browse Marketplace
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />

      {activeService && (
        <BookingCheckoutModal service={activeService} onClose={() => setActiveService(null)} />
      )}
    </div>
  );
}
