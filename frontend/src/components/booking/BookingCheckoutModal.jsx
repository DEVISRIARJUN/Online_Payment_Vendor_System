import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { addDays, format } from "date-fns";
import { Calendar, CheckCircle2, Clock, CreditCard, Lock, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { bookingsApi, paymentsApi } from "../../api/endpoints";
import { useAuthStore } from "../../store/authStore";
import { formatINR, getApiErrorMessage } from "../../utils/format";

export function BookingCheckoutModal({ service, onClose }) {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const today = new Date();
  const next10Days = Array.from({ length: 10 }, (_, idx) => addDays(today, idx));

  const [selectedDate, setSelectedDate] = useState(format(today, "yyyy-MM-dd"));
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [serviceMode, setServiceMode] = useState(
    service.service_mode === "IN_PERSON" ? "IN_PERSON" : "ONLINE"
  );
  const [notes, setNotes] = useState("");
  const [processing, setProcessing] = useState(false);
  const [simulatorOrder, setSimulatorOrder] = useState(null);
  const [simMethod, setSimMethod] = useState("upi");

  const { data: slotData, isLoading: loadingSlots } = useQuery({
    queryKey: ["slots", service.id, selectedDate],
    queryFn: () => bookingsApi.getAvailableSlots(service.id, selectedDate),
    enabled: !!service?.id && !!selectedDate,
  });

  const handleBookAndPay = async () => {
    if (!user) {
      toast.info("Please sign in to complete your booking.");
      onClose();
      navigate("/login");
      return;
    }
    if (!selectedSlot) {
      toast.error("Please select an available time slot.");
      return;
    }

    setProcessing(true);
    try {
      const booking = await bookingsApi.createBooking({
        service_id: service.id,
        booking_date: selectedDate,
        start_time: selectedSlot.start_time,
        service_mode: serviceMode,
        notes,
      });

      const orderResp = await paymentsApi.createOrder(booking.id);

      if (orderResp.is_test_mode || !window.Razorpay) {
        setSimulatorOrder({ ...orderResp, booking });
        setProcessing(false);
        return;
      }

      const options = {
        key: orderResp.razorpay_key_id,
        amount: orderResp.amount_paise,
        currency: orderResp.currency,
        name: "BookifyPro",
        description: `${service.title} with ${service.vendor_name}`,
        order_id: orderResp.order_id,
        prefill: orderResp.prefill,
        theme: { color: "#6366f1" },
        handler: async function (response) {
          await paymentsApi.verifyPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          toast.success("Booking confirmed! Receipt sent to your email.");
          onClose();
          navigate("/customer");
        },
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not reserve this slot."));
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulatorPay = async () => {
    setProcessing(true);
    try {
      await paymentsApi.verifyPayment({
        razorpay_order_id: simulatorOrder.order_id,
        simulate_success: true,
        method: simMethod,
      });
      toast.success("Payment verified & Booking confirmed!");
      onClose();
      navigate("/customer");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Payment verification failed."));
    } finally {
      setProcessing(false);
    }
  };

  const pricing = slotData?.pricing;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-md">
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                {service.vendor_name}
              </p>
            </div>
            <h2 className="font-display text-lg font-extrabold text-slate-900">{service.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step Bar */}
        <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-2.5 flex items-center gap-4 text-xs font-semibold">
          <span className={!simulatorOrder ? "text-indigo-600" : "text-emerald-600"}>
            1. Pick Date & Time
          </span>
          <span className="text-slate-300">→</span>
          <span className={selectedSlot && !simulatorOrder ? "text-indigo-600" : simulatorOrder ? "text-emerald-600" : "text-slate-400"}>
            2. Review Price
          </span>
          <span className="text-slate-300">→</span>
          <span className={simulatorOrder ? "text-indigo-600" : "text-slate-400"}>
            3. Razorpay Checkout
          </span>
        </div>

        {simulatorOrder ? (
          <div className="p-6 space-y-5">
            <div className="rounded-2xl hero-aurora p-5 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                  Razorpay Secure Checkout (Test Simulator)
                </span>
                <Lock className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold">
                {formatINR(simulatorOrder.booking.total_amount)}
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Order: {simulatorOrder.order_id} • Ref: {simulatorOrder.booking.booking_reference}
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase text-slate-500">
                Choose Payment Method
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "upi", label: "UPI / GPay" },
                  { id: "card", label: "Credit / Debit Card" },
                  { id: "netbanking", label: "NetBanking" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setSimMethod(m.id)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      simMethod === m.id
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/20"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Slot reserved for 10 minutes. Payment triggers HMAC-SHA256 verification & instant confirmation.
            </div>

            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Pay Later
              </button>
              <button
                disabled={processing}
                onClick={handleSimulatorPay}
                className="flex-[2] inline-flex items-center justify-center gap-2 rounded-xl btn-primary-grad py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 disabled:opacity-60"
              >
                <CreditCard className="h-4 w-4" />
                {processing ? "Verifying HMAC..." : `Pay ${formatINR(simulatorOrder.booking.total_amount)}`}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <Calendar className="h-4 w-4 text-indigo-600" /> Select a Date
              </label>
              <div className="mt-3 flex gap-2.5 overflow-x-auto pb-2">
                {next10Days.map((d) => {
                  const val = format(d, "yyyy-MM-dd");
                  const active = selectedDate === val;
                  return (
                    <button
                      key={val}
                      onClick={() => {
                        setSelectedDate(val);
                        setSelectedSlot(null);
                      }}
                      className={`flex min-w-[74px] flex-col items-center rounded-2xl border px-3 py-2.5 text-center transition ${
                        active
                          ? "border-transparent btn-primary-grad text-white shadow-md shadow-indigo-500/25"
                          : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40"
                      }`}
                    >
                      <span className={`text-[11px] font-medium ${active ? "text-indigo-100" : "text-slate-400"}`}>
                        {format(d, "EEE")}
                      </span>
                      <span className="font-display text-base font-extrabold">{format(d, "d")}</span>
                      <span className={`text-[11px] ${active ? "text-indigo-100" : "text-slate-400"}`}>
                        {format(d, "MMM")}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <Clock className="h-4 w-4 text-indigo-600" /> Available Time Slots ({service.duration_minutes} mins)
              </label>
              {loadingSlots ? (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="h-11 animate-pulse rounded-xl bg-slate-100" />
                  ))}
                </div>
              ) : slotData?.slots?.length ? (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {slotData.slots.map((slot) => {
                    const active = selectedSlot?.start_time === slot.start_time;
                    return (
                      <button
                        key={slot.start_time}
                        onClick={() => setSelectedSlot(slot)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                          active
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/25"
                            : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/30"
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-indigo-600" : "bg-emerald-500"}`} />
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-500">
                  No open slots on this date. Try another day above!
                </p>
              )}
            </div>

            {service.service_mode === "BOTH" && (
              <div>
                <label className="text-sm font-bold text-slate-800">Session Format</label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  {["ONLINE", "IN_PERSON"].map((m) => (
                    <button
                      key={m}
                      onClick={() => setServiceMode(m)}
                      className={`rounded-xl border py-2.5 text-xs font-semibold transition ${
                        serviceMode === m
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {m === "ONLINE" ? "Online Video Call" : "In-Person Visit"}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="text-sm font-bold text-slate-800">Notes for Vendor (optional)</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share your goals, address, or context ahead of the session..."
                className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {pricing && (
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-slate-50 to-indigo-50/40 p-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Service Fee</span>
                  <span className="font-medium text-slate-800">{formatINR(pricing.service_amount)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Platform Protection & Booking Fee</span>
                  <span className="font-medium text-slate-800">{formatINR(pricing.convenience_fee)}</span>
                </div>
                {Number(pricing.tax_amount) > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Taxes (GST)</span>
                    <span className="font-medium text-slate-800">{formatINR(pricing.tax_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-indigo-100 pt-2.5 font-display text-base font-extrabold text-slate-900">
                  <span>Total Payable</span>
                  <span className="text-indigo-700">{formatINR(pricing.total_amount)}</span>
                </div>
              </div>
            )}

            <button
              disabled={!selectedSlot || processing}
              onClick={handleBookAndPay}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl btn-primary-grad py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {processing
                ? "Reserving Slot..."
                : `Reserve Slot & Pay ${pricing ? formatINR(pricing.total_amount) : formatINR(service.price)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
