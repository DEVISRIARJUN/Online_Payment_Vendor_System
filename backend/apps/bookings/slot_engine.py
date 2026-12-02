"""Real-time availability slot calculation and pricing calculator."""
from datetime import datetime, time, timedelta
from decimal import Decimal, ROUND_HALF_UP
from django.utils import timezone

from apps.core.models import PlatformSetting
from apps.services.models import Service
from apps.vendors.models import AvailabilityException, VendorAvailability, VendorProfile
from .models import Booking


def _to_dt(d, t: time) -> datetime:
    return datetime.combine(d, t)


def get_available_slots(vendor: VendorProfile, service: Service, target_date) -> list[dict]:
    """Compute available non-overlapping booking slots for a vendor & service on target_date."""
    now = timezone.localtime()
    if target_date < now.date():
        return []

    exception = AvailabilityException.objects.filter(vendor=vendor, date=target_date).first()
    windows: list[tuple[time, time]] = []

    if exception:
        if exception.is_closed:
            return []
        if exception.custom_start_time and exception.custom_end_time:
            windows.append((exception.custom_start_time, exception.custom_end_time))
    else:
        weekday = target_date.weekday()
        rules = VendorAvailability.objects.filter(
            vendor=vendor, day_of_week=weekday, is_available=True
        ).order_by("start_time")
        windows = [(r.start_time, r.end_time) for r in rules]

    if not windows:
        return []

    # Active bookings occupying slots
    active_bookings = Booking.objects.filter(
        vendor=vendor,
        booking_date=target_date,
    ).filter(
        status__in=[Booking.Status.CONFIRMED, Booking.Status.COMPLETED]
    ) | Booking.objects.filter(
        vendor=vendor,
        booking_date=target_date,
        status=Booking.Status.PENDING_PAYMENT,
        expires_at__gt=now,
    )

    occupied = [
        (b.start_time, b.end_time) for b in active_bookings.order_by("start_time")
    ]

    duration = timedelta(minutes=service.duration_minutes)
    step = timedelta(minutes=service.duration_minutes + service.buffer_minutes)
    min_lead_dt = now.replace(tzinfo=None) + timedelta(minutes=15)

    slots = []
    for win_start, win_end in windows:
        cursor = _to_dt(target_date, win_start)
        end_dt = _to_dt(target_date, win_end)
        while cursor + duration <= end_dt:
            slot_end_dt = cursor + duration
            if target_date == now.date() and cursor < min_lead_dt:
                cursor += step
                continue

            s_time = cursor.time()
            e_time = slot_end_dt.time()
            overlaps = any(not (e_time <= b_start or s_time >= b_end) for b_start, b_end in occupied)
            if not overlaps:
                slots.append(
                    {
                        "start_time": s_time.strftime("%H:%M"),
                        "end_time": e_time.strftime("%H:%M"),
                        "label": f"{cursor.strftime('%I:%M %p')} - {slot_end_dt.strftime('%I:%M %p')}",
                    }
                )
            cursor += step

    return slots


def calculate_booking_pricing(vendor: VendorProfile, service: Service) -> dict:
    """Compute server-authoritative customer total, platform commission, and vendor earning."""
    settings_obj = PlatformSetting.get_solo()
    service_amount = Decimal(service.price).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    convenience_fee = (
        service_amount * settings_obj.convenience_fee_percent / Decimal("100")
    ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    taxable = service_amount + convenience_fee
    tax_amount = (
        taxable * settings_obj.tax_percent / Decimal("100")
    ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    total_amount = (service_amount + convenience_fee + tax_amount).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )

    if vendor.commission_rate_override is not None:
        commission_rate = vendor.commission_rate_override
    elif vendor.subscription_tier == VendorProfile.SubscriptionTier.PRO:
        commission_rate = settings_obj.pro_commission_percent
    else:
        commission_rate = settings_obj.default_commission_percent

    platform_commission = (
        service_amount * commission_rate / Decimal("100")
    ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    vendor_earning = (service_amount - platform_commission).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )

    return {
        "service_amount": service_amount,
        "convenience_fee": convenience_fee,
        "tax_amount": tax_amount,
        "total_amount": total_amount,
        "commission_rate_applied": commission_rate,
        "platform_commission": platform_commission,
        "vendor_earning": vendor_earning,
    }
