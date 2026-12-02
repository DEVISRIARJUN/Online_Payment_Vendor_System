"""Async Celery notification tasks."""
from datetime import timedelta
from celery import shared_task
from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from apps.bookings.models import Booking


@shared_task
def send_booking_confirmed_email(booking_id: str) -> None:
    booking = Booking.objects.select_related("customer", "vendor__user", "service").filter(pk=booking_id).first()
    if not booking:
        return
    send_mail(
        subject=f"Booking Confirmed: {booking.booking_reference} — {booking.service.title}",
        message=(
            f"Hi {booking.customer.full_name},\n\n"
            f"Your booking with {booking.vendor.business_name} is confirmed!\n"
            f"Reference: {booking.booking_reference}\n"
            f"Date: {booking.booking_date} at {booking.start_time.strftime('%I:%M %p')}\n"
            f"Total Paid: INR {booking.total_amount}\n"
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[booking.customer.email, booking.vendor.user.email],
        fail_silently=True,
    )


@shared_task
def send_booking_cancelled_email(booking_id: str) -> None:
    booking = Booking.objects.select_related("customer", "vendor__user", "service").filter(pk=booking_id).first()
    if not booking:
        return
    send_mail(
        subject=f"Booking Cancelled: {booking.booking_reference}",
        message=(
            f"Booking {booking.booking_reference} ({booking.service.title}) on {booking.booking_date} "
            f"was cancelled by {booking.cancelled_by}. Reason: {booking.cancellation_reason}"
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[booking.customer.email, booking.vendor.user.email],
        fail_silently=True,
    )


@shared_task
def send_upcoming_booking_reminders() -> int:
    now = timezone.localtime()
    tomorrow = (now + timedelta(hours=24)).date()
    upcoming = Booking.objects.filter(
        status=Booking.Status.CONFIRMED,
        booking_date=tomorrow,
        reminder_sent=False,
    ).select_related("customer", "vendor", "service")
    count = 0
    for b in upcoming:
        send_mail(
            subject=f"Reminder: Upcoming Booking {b.booking_reference} Tomorrow",
            message=f"Hi {b.customer.full_name}, reminder for {b.service.title} with {b.vendor.business_name} at {b.start_time}.",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[b.customer.email],
            fail_silently=True,
        )
        b.reminder_sent = True
        b.save(update_fields=["reminder_sent"])
        count += 1
    return count
