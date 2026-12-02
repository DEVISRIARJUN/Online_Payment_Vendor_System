"""Celery background tasks for booking expiry and escrow release."""
from datetime import datetime
from celery import shared_task
from django.db import transaction
from django.utils import timezone
from .models import Booking


@shared_task
def expire_unpaid_bookings() -> int:
    """Release calendar slots held by abandoned PENDING_PAYMENT bookings."""
    now = timezone.now()
    expired_count = Booking.objects.filter(
        status=Booking.Status.PENDING_PAYMENT,
        expires_at__lt=now,
    ).update(status=Booking.Status.EXPIRED)
    return expired_count


@shared_task
def auto_complete_past_bookings() -> int:
    """Auto-complete confirmed bookings whose end_time has passed and release escrow."""
    from apps.payments.services import release_booking_escrow_to_vendor

    now = timezone.localtime()
    candidates = Booking.objects.filter(
        status=Booking.Status.CONFIRMED,
        booking_date__lte=now.date(),
    )
    completed = 0
    for booking in candidates:
        slot_end_dt = timezone.make_aware(datetime.combine(booking.booking_date, booking.end_time))
        if slot_end_dt < now:
            with transaction.atomic():
                locked = Booking.objects.select_for_update().get(pk=booking.id)
                if locked.status == Booking.Status.CONFIRMED:
                    locked.status = Booking.Status.COMPLETED
                    locked.completed_at = now
                    locked.save()
                    release_booking_escrow_to_vendor(locked)
                    completed += 1
    return completed
