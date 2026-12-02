import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { RotateCcw, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { marketplaceApi } from "../../api/endpoints";
import { ServiceCard } from "../../components/marketplace/ServiceCard";
import { BookingCheckoutModal } from "../../components/booking/BookingCheckoutModal";
import { Navbar } from "../../components/common/Navbar";
import { Footer } from "../../components/common/Footer";

const CAT_PILL_STYLES = [
  "bg-indigo-100 text-indigo-800 border-indigo-200 hover:bg-indigo-200",
  "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200",
  "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200",
  "bg-sky-100 text-sky-800 border-sky-200 hover:bg-sky-200",
  "bg-rose-100 text-rose-800 border-rose-200 hover:bg-rose-200",
  "bg-violet-100 text-violet-800 border-violet-200 hover:bg-violet-200",
];

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [mode, setMode] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [ordering, setOrdering] = useState("-vendor__is_featured");
  const [activeService, setActiveService] = useState(null);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: marketplaceApi.getCategories,
  });

  const { data: servicesData, isLoading } = useQuery({
    queryKey: ["explore-services", search, category, mode, maxPrice, ordering],
    queryFn: () =>
      marketplaceApi.getServices({
        search: search || undefined,
        category: category || undefined,
        service_mode: mode || undefined,
        max_price: maxPrice || undefined,
        ordering,
        page_size: 24,
      }),
  });

  const selectCategory = (slug) => {
    const next = category === slug ? "" : slug;
    setCategory(next);
    setSearchParams(next ? { category: next } : {});
  };

  const getSituationBg = () => {
    if (category === "health-wellness") return "bg-situation-wellness";
    if (category === "home-interior" || category === "photography-media") return "bg-situation-warm";
    if (category === "beauty-grooming") return "bg-situation-beauty";
    return "bg-situation-explore";
  };

  const getBannerGradient = () => {
    if (category === "health-wellness") return "from-emerald-600 via-teal-600 to-sky-600";
    if (category === "home-interior" || category === "photography-media")
      return "from-amber-500 via-orange-500 to-rose-500";
    if (category === "beauty-grooming") return "from-rose-500 via-pink-600 to-purple-600";
    return "from-indigo-600 via-violet-600 to-fuchsia-600";
  };

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-500 ${getSituationBg()}`}>
      <Navbar />

      {/* Vibrant Explore Banner */}
      <section className={`bg-gradient-to-r ${getBannerGradient()} text-white transition-all duration-500`}>
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-amber-200 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" /> Live Marketplace Catalog
              </span>
              <h1 className="mt-2.5 font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
                Explore & Book Services
              </h1>
              <p className="mt-1 text-sm text-indigo-100">
                Choose a specialty, compare upfront prices, and lock your preferred time slot instantly.
              </p>
            </div>

            <div className="flex items-center gap-2.5 rounded-2xl bg-white p-2 shadow-xl shadow-indigo-950/25 w-full md:w-96">
              <Search className="ml-2 h-4 w-4 text-indigo-500 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search service, vendor, city..."
                className="w-full py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Quick Category Pills */}
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              onClick={() => selectCategory("")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                category === ""
                  ? "bg-white text-indigo-700 shadow-md"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              All Specialties
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => selectCategory(c.slug)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  category === c.slug
                    ? "bg-amber-300 text-slate-950 shadow-md"
                    : "bg-white/15 text-white hover:bg-white/25"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-4">
          <aside className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white h-fit shadow-sm">
            <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />
            <div className="p-5 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
                  <SlidersHorizontal className="h-4 w-4 text-indigo-600" /> Smart Filters
                </div>
                <button
                  onClick={() => {
                    setSearch("");
                    setCategory("");
                    setMode("");
                    setMaxPrice("");
                    setSearchParams({});
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Specialty
                </label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {categories.map((c, idx) => (
                    <button
                      key={c.id}
                      onClick={() => selectCategory(c.slug)}
                      className={`rounded-xl border px-2.5 py-1 text-xs font-semibold transition ${
                        category === c.slug
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                          : CAT_PILL_STYLES[idx % CAT_PILL_STYLES.length]
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Session Format
                </label>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {[
                    { id: "", label: "Any" },
                    { id: "ONLINE", label: "Online" },
                    { id: "IN_PERSON", label: "In-Person" },
                    { id: "BOTH", label: "Flexible" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setMode(f.id)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition ${
                        mode === f.id
                          ? "border-teal-600 bg-teal-50 text-teal-800"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Max Budget (INR)
                </label>
                <input
                  type="number"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="e.g. 3000"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Sort By
                </label>
                <select
                  value={ordering}
                  onChange={(e) => setOrdering(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="-vendor__is_featured">Featured & Top Rated</option>
                  <option value="price">Price: Low to High</option>
                  <option value="-price">Price: High to Low</option>
                  <option value="-created_at">Newest</option>
                </select>
              </div>
            </div>
          </aside>

          <div className="lg:col-span-3">
            {isLoading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-80 animate-pulse rounded-3xl bg-slate-200" />
                ))}
              </div>
            ) : servicesData?.results?.length ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {servicesData.results.map((svc) => (
                  <ServiceCard key={svc.id} service={svc} onBook={setActiveService} />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-indigo-200 bg-white p-12 text-center">
                <p className="font-display text-lg font-bold text-slate-800">No matching services found</p>
                <p className="mt-1 text-sm text-slate-500">Try clearing a filter or picking another specialty above.</p>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />

      {activeService && (
        <BookingCheckoutModal service={activeService} onClose={() => setActiveService(null)} />
      )}
    </div>
  );
}
