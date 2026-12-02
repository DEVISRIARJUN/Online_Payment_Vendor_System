import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { BadgeCheck, MapPin, Sparkles, Star } from "lucide-react";
import { marketplaceApi } from "../../api/endpoints";
import { Navbar } from "../../components/common/Navbar";
import { Footer } from "../../components/common/Footer";

const BORDER_ACCENTS = [
  "border-t-indigo-500",
  "border-t-teal-500",
  "border-t-amber-500",
  "border-t-rose-500",
  "border-t-violet-500",
];

export function VendorsDirectoryPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["vendors-directory"],
    queryFn: () => marketplaceApi.getVendors({ page_size: 24 }),
  });

  return (
    <div className="min-h-screen flex flex-col bg-situation-vendors">
      <Navbar />

      <section className="bg-gradient-to-r from-teal-600 via-emerald-600 to-cyan-600 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-emerald-100">
            <BadgeCheck className="h-3.5 w-3.5" /> KYC-Checked Specialists
          </span>
          <h1 className="mt-2.5 font-display text-3xl sm:text-4xl font-extrabold">
            Verified Top Vendors
          </h1>
          <p className="mt-1 text-sm text-teal-100">
            Explore vetted experts, check their weekly availability, and book directly from their storefront.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 animate-pulse rounded-3xl bg-slate-200" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data?.results?.map((v, idx) => (
              <Link
                key={v.id}
                to={`/vendors/${v.slug}`}
                className={`group overflow-hidden rounded-3xl border border-slate-200 border-t-4 ${
                  BORDER_ACCENTS[idx % BORDER_ACCENTS.length]
                } bg-white shadow-sm hover:-translate-y-1 hover:shadow-xl transition`}
              >
                <div className="relative h-40 bg-slate-200">
                  <img
                    src={
                      v.cover_image_url ||
                      "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop"
                    }
                    alt={v.business_name}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
                  {v.is_featured && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950 shadow">
                      <Sparkles className="h-3 w-3" /> Featured
                    </span>
                  )}
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-700">
                      {v.category_name}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-bold text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {Number(v.rating_avg).toFixed(1)} ({v.total_reviews})
                    </span>
                  </div>
                  <h2 className="mt-2.5 font-display text-lg font-bold text-slate-900 group-hover:text-teal-700 transition">
                    {v.business_name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 line-clamp-2">{v.tagline}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-teal-600" /> {v.city || "Remote"}
                    </span>
                    {v.subscription_tier === "PRO" && (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                        <BadgeCheck className="h-3.5 w-3.5" /> PRO
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
