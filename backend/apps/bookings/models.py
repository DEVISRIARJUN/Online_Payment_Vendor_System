"""Booking model with financial snapshot and slot reservation lifecycle."""
import random
import string
from django.conf import settings
from django.db import models
from apps.core.models import TimeStampedModel
from apps.services.models import Service
from apps.vendors.models import VendorProfile


def generate_booking_ref() -> str:
    chars = "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"BK-{chars}"


class Booking(TimeStampedModel):
    class Status(models.TextChoices):
        PENDING_PAYMENT = "PENDING_PAYMENT", "Pending Payment"
        CONFIRMED = "CONFIRMED", "Confirmed"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"
        EXPIRED = "EXPIRED", "Expired"

    booking_reference = models.CharField(
        max_length=20, unique=True, default=generate_booking_ref, db_index=True
    )
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="customer_bookings"
    )
    vendor = models.ForeignKey(
        VendorProfile, on_delete=models.CASCADE, related_name="vendor_bookings"
    )
    service = models.ForeignKey(
        Service, on_delete=models.PROTECT, related_name="bookings"
    )
    booking_date = models.DateField(db_index=True)
    start_time = models.TimeField()
    end_time = models.TimeField()
    service_mode = models.CharField(max_length=20, default="ONLINE")
    notes = models.TextField(blank=True, default="")

    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.PENDING_PAYMENT, db_index=True
    )
    expires_at = models.DateTimeField(null=True, blank=True, db_index=True)

    # Financial breakdown snapshot (immutable once booked)
    service_amount = models.DecimalField(max_digits=10, decimal_places=2)
    convenience_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    commission_rate_applied = models.DecimalField(max_digits=5, decimal_places=2, default=10)
    platform_commission = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    vendor_earning = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    cancelled_by = models.CharField(max_length=20, blank=True, default="")
    cancellation_reason = models.TextField(blank=True, default="")
    cancelled_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    escrow_released = models.BooleanField(default=False)
    reminder_sent = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["vendor", "booking_date", "status"]),
            models.Index(fields=["customer", "status"]),
        ]

    def __str__(self) -> str:
        return f"{self.booking_reference} ({self.status})"
