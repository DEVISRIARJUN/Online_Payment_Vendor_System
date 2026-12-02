import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { BadgeCheck, Clock, MapPin, Star } from "lucide-react";
import { marketplaceApi } from "../../api/endpoints";
import { ServiceCard } from "../../components/marketplace/ServiceCard";
import { BookingCheckoutModal } from "../../components/booking/BookingCheckoutModal";
import { Navbar } from "../../components/common/Navbar";
import { Footer } from "../../components/common/Footer";
import { formatTime12 } from "../../utils/format";

export function VendorDetailPage() {
  const { slug } = useParams();
  const [activeService, setActiveService] = useState(null);

  const { data: vendor, isLoading } = useQuery({
    queryKey: ["vendor", slug],
    queryFn: () => marketplaceApi.getVendorBySlug(slug),
  });

  const { data: servicesData } = useQuery({
    queryKey: ["vendor-services", slug],
    queryFn: () => marketplaceApi.getServices({ vendor: slug, page_size: 20 }),
  });

  const { data: reviewsData } = useQuery({
    queryKey: ["vendor-reviews", slug],
    queryFn: () => marketplaceApi.getVendorReviews(slug),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-6xl p-8">
          <div className="h-64 animate-pulse rounded-3xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (!vendor) return null;

  return (
    <div className="min-h-screen flex flex-col bg-situation-storefront">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-10">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="h-52 w-full bg-slate-900 relative">
            <img
              src={
                vendor.cover_image_url ||
                "https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&auto=format&fit=crop"
              }
              alt={vendor.business_name}
              className="h-full w-full object-cover opacity-80"
            />
          </div>
          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-indigo-50 px-3 py-1 font-bold text-indigo-700">
                {vendor.category_name}
              </span>
              {vendor.subscription_tier === "PRO" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 font-bold text-emerald-700">
                  <BadgeCheck className="h-3.5 w-3.5" /> PRO Verified Partner
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 font-bold text-amber-700">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {Number(vendor.rating_avg).toFixed(1)} ({vendor.total_reviews} reviews)
              </span>
            </div>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-slate-900">
              {vendor.business_name}
            </h1>
            <p className="mt-1 text-base font-medium text-indigo-600">{vendor.tagline}</p>
            <p className="mt-4 text-sm text-slate-600 leading-relaxed max-w-3xl">{vendor.bio}</p>

            <div className="mt-6 flex flex-wrap gap-6 text-xs text-slate-500 border-t border-slate-100 pt-4">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" />
                {vendor.city || "Remote"} {vendor.is_remote_available ? "• Online Available" : ""}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-slate-400" />
                {vendor.weekly_availability?.length || 0} active days / week
              </span>
            </div>
          </div>
        </div>

        <section>
          <h2 className="font-display text-2xl font-extrabold text-slate-900 mb-5">
            Services Offered
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {servicesData?.results?.map((svc) => (
              <ServiceCard key={svc.id} service={svc} onBook={setActiveService} />
            ))}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 h-fit">
            <h3 className="font-display text-lg font-bold text-slate-900 mb-4">Weekly Hours</h3>
            <ul className="space-y-2.5 text-sm">
              {vendor.weekly_availability?.map((slot) => (
                <li key={slot.id} className="flex justify-between text-slate-600">
                  <span className="font-medium text-slate-800">{slot.day_name}</span>
                  <span>
                    {formatTime12(slot.start_time)} – {formatTime12(slot.end_time)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-lg font-bold text-slate-900 mb-4">
              Verified Customer Reviews
            </h3>
            {reviewsData?.results?.length ? (
              <div className="space-y-4">
                {reviewsData.results.map((r) => (
                  <div key={r.id} className="border-b border-slate-100 pb-4 last:border-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-slate-900">{r.customer_name}</p>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {r.rating}.0
                      </span>
                    </div>
                    <p className="text-xs text-indigo-600 mt-0.5">{r.service_title}</p>
                    <p className="mt-2 text-sm text-slate-600">{r.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No reviews yet.</p>
            )}
          </div>
        </section>
      </main>
      <Footer />

      {activeService && (
        <BookingCheckoutModal service={activeService} onClose={() => setActiveService(null)} />
      )}
    </div>
  );
}
