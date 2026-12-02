import { ArrowRight, Clock, MapPin, Sparkles, Star, Video } from "lucide-react";
import { Link } from "react-router-dom";
import { formatINR } from "../../utils/format";

export function ServiceCard({ service, onBook }) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-2xl hover:shadow-indigo-500/10">
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        <img
          src={
            service.image_url ||
            "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=700&auto=format&fit=crop"
          }
          alt={service.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
        <div className="absolute top-3.5 left-3.5 flex gap-1.5">
          {service.vendor_is_featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950 shadow-sm">
              <Sparkles className="h-3 w-3" /> Featured
            </span>
          )}
          {service.category_name && (
            <span className="rounded-full bg-slate-950/70 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-md">
              {service.category_name}
            </span>
          )}
        </div>
        <div className="absolute bottom-3 left-3.5 flex items-center gap-1.5 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
          Live Slots
        </div>
        <div className="absolute bottom-3 right-3.5 rounded-xl bg-white/95 px-3 py-1 text-sm font-extrabold text-slate-900 shadow-md backdrop-blur">
          {formatINR(service.price)}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <Link
            to={`/vendors/${service.vendor_slug}`}
            className="font-semibold text-indigo-600 hover:text-violet-700 hover:underline truncate"
          >
            {service.vendor_name}
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-bold text-amber-700 shrink-0">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {Number(service.vendor_rating || 0).toFixed(1)}
            <span className="font-normal text-amber-600/80">({service.vendor_reviews})</span>
          </span>
        </div>

        <h3 className="mt-2.5 font-display text-lg font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-700 transition">
          {service.title}
        </h3>
        <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 flex-1 leading-relaxed">
          {service.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 font-medium text-slate-700">
            <Clock className="h-3.5 w-3.5 text-indigo-500" />
            {service.duration_minutes} mins
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 font-medium text-slate-700">
            {service.service_mode === "ONLINE" ? (
              <>
                <Video className="h-3.5 w-3.5 text-violet-500" /> Online Session
              </>
            ) : (
              <>
                <MapPin className="h-3.5 w-3.5 text-teal-600" /> {service.vendor_city || "In-Person"}
              </>
            )}
          </span>
        </div>

        <button
          onClick={() => onBook(service)}
          className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-2xl btn-primary-grad py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition group-hover:shadow-lg group-hover:shadow-indigo-500/30"
        >
          Pick Slot & Book <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
}
