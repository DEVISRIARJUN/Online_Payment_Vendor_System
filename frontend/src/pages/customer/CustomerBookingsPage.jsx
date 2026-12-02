import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Clock, CreditCard, Search, Star, XCircle } from "lucide-react";
import { toast } from "sonner";
import { bookingsApi, paymentsApi } from "../../api/endpoints";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { formatINR, formatTime12, STATUS_BADGE } from "../../utils/format";

const CUSTOMER_NAV = [
  { to: "/customer", label: "My Bookings", icon: Calendar, end: true },
  { to: "/explore", label: "Book New Service", icon: Search },
];

export function CustomerBookingsPage() {
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState("");
  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["my-bookings", filterStatus],
    queryFn: () => bookingsApi.listBookings({ status: filterStatus || undefined, page_size: 50 }),
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }) => bookingsApi.cancelBooking(id, reason),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      const refAmt = res.refund?.refund_amount;
      toast.success(
        refAmt
          ? `Booking cancelled. Refund of ${formatINR(refAmt)} (${res.refund.refund_percent}%) initiated.`
          : "Booking cancelled."
      );
    },
    onError: (err) => toast.error(err.response?.data?.detail || "Could not cancel booking."),
  });

  const reviewMutation = useMutation({
    mutationFn: (payload) => bookingsApi.createReview(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      toast.success("Thank you! Your verified review has been published.");
      setReviewTarget(null);
      setComment("");
    },
    onError: (err) => toast.error(err.response?.data?.detail || "Could not submit review."),
  });

  const handleCompletePendingPayment = async (bookingId) => {
    try {
      const orderResp = await paymentsApi.createOrder(bookingId);
      if (orderResp.is_test_mode) {
        await paymentsApi.verifyPayment({
          razorpay_order_id: orderResp.order_id,
          simulate_success: true,
          method: "upi",
        });
        queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
        toast.success("Payment verified & Booking confirmed!");
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || "Payment could not be completed.");
    }
  };

  return (
    <DashboardLayout
      title="My Bookings"
      subtitle="Track upcoming sessions, manage cancellations, and leave verified reviews"
      navItems={CUSTOMER_NAV}
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {["", "CONFIRMED", "PENDING_PAYMENT", "COMPLETED", "CANCELLED"].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold border transition ${
              filterStatus === s
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {s ? s.replace("_", " ") : "All Bookings"}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : data?.results?.length ? (
        <div className="space-y-4">
          {data.results.map((b) => {
            const borderTint =
              b.status === "COMPLETED"
                ? "border-l-4 border-l-emerald-500"
                : b.status === "CONFIRMED"
                ? "border-l-4 border-l-indigo-500"
                : b.status === "PENDING_PAYMENT"
                ? "border-l-4 border-l-amber-500"
                : "border-l-4 border-l-rose-400";
            return (
            <div
              key={b.id}
              className={`rounded-2xl border border-slate-200/80 ${borderTint} bg-white/95 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500">
                    {b.booking_reference}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      STATUS_BADGE[b.status] || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {b.status.replace("_", " ")}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    {b.service_mode}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">{b.service_title}</h3>
                <p className="text-sm text-indigo-600 font-medium">{b.vendor_name}</p>
                <div className="flex flex-wrap gap-4 text-xs text-slate-500 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> {b.booking_date}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {formatTime12(b.start_time)} – {formatTime12(b.end_time)}
                  </span>
                  <span className="font-semibold text-slate-800">
                    Total Paid: {formatINR(b.total_amount)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {b.status === "PENDING_PAYMENT" && (
                  <button
                    onClick={() => handleCompletePendingPayment(b.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    <CreditCard className="h-3.5 w-3.5" /> Complete Payment
                  </button>
                )}
                {["PENDING_PAYMENT", "CONFIRMED"].includes(b.status) && (
                  <button
                    onClick={() => {
                      const reason = window.prompt("Optional cancellation reason:") || "Customer requested cancellation";
                      cancelMutation.mutate({ id: b.id, reason });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}
                {b.status === "COMPLETED" && !b.has_review && (
                  <button
                    onClick={() => setReviewTarget(b)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
                  >
                    <Star className="h-3.5 w-3.5" /> Rate & Review
                  </button>
                )}
              </div>
            </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="font-display text-lg font-bold text-slate-800">No bookings yet</p>
          <p className="mt-1 text-sm text-slate-500">Explore verified experts and reserve your first session.</p>
        </div>
      )}

      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-lg font-bold">
              Review {reviewTarget.vendor_name}
            </h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  onClick={() => setRating(num)}
                  className={`rounded-lg p-2 border ${
                    rating >= num ? "border-amber-400 bg-amber-50 text-amber-500" : "border-slate-200 text-slate-300"
                  }`}
                >
                  <Star className="h-5 w-5 fill-current" />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setReviewTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  reviewMutation.mutate({ booking: reviewTarget.id, rating, comment })
                }
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
              >
                Submit Review
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
