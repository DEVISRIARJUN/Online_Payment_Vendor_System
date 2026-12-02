"""Payment, Refund, WebhookEvent, VendorWallet, and Payout models."""
from django.db import models
from apps.bookings.models import Booking
from apps.core.models import TimeStampedModel
from apps.vendors.models import VendorProfile


class Payment(TimeStampedModel):
    class Purpose(models.TextChoices):
        BOOKING = "BOOKING", "Service Booking"
        VENDOR_PRO_UPGRADE = "VENDOR_PRO_UPGRADE", "Vendor Pro Plan Upgrade"
        VENDOR_FEATURED_BOOST = "VENDOR_FEATURED_BOOST", "Vendor Featured Boost"

    class Status(models.TextChoices):
        CREATED = "CREATED", "Created"
        CAPTURED = "CAPTURED", "Captured"
        FAILED = "FAILED", "Failed"
        REFUNDED = "REFUNDED", "Refunded"

    purpose = models.CharField(max_length=30, choices=Purpose.choices, default=Purpose.BOOKING)
    booking = models.OneToOneField(
        Booking, on_delete=models.CASCADE, related_name="payment", null=True, blank=True
    )
    vendor = models.ForeignKey(
        VendorProfile, on_delete=models.CASCADE, related_name="upgrade_payments", null=True, blank=True
    )
    razorpay_order_id = models.CharField(max_length=120, unique=True, db_index=True)
    razorpay_payment_id = models.CharField(max_length=120, unique=True, null=True, blank=True)
    razorpay_signature = models.CharField(max_length=255, blank=True, default="")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=10, default="INR")
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.CREATED, db_index=True
    )
    payment_method = models.CharField(max_length=50, blank=True, default="")
    is_test_mode = models.BooleanField(default=False)
    raw_response = models.JSONField(default=dict, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.razorpay_order_id} ({self.status} - ₹{self.amount})"


class Refund(TimeStampedModel):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        PROCESSED = "PROCESSED", "Processed"
        FAILED = "FAILED", "Failed"

    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name="refunds")
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, related_name="refunds")
    razorpay_refund_id = models.CharField(max_length=120, blank=True, default="")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    reason = models.TextField(blank=True, default="")

    def __str__(self) -> str:
        return f"Refund ₹{self.amount} for {self.booking.booking_reference}"


class WebhookEvent(TimeStampedModel):
    """Stores Razorpay webhook events for idempotent processing and auditability."""

    event_id = models.CharField(max_length=150, unique=True, db_index=True)
    event_type = models.CharField(max_length=100, db_index=True)
    payload = models.JSONField(default=dict)
    signature_valid = models.BooleanField(default=False)
    processed = models.BooleanField(default=False)
    error_message = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.event_type} [{self.event_id}]"


class VendorWallet(TimeStampedModel):
    vendor = models.OneToOneField(
        VendorProfile, on_delete=models.CASCADE, related_name="wallet"
    )
    pending_balance = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    available_balance = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_earned = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_withdrawn = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    def __str__(self) -> str:
        return f"Wallet ({self.vendor.business_name}) - Avail: ₹{self.available_balance}"


class WalletTransaction(TimeStampedModel):
    class TxType(models.TextChoices):
        CREDIT_ESCROW = "CREDIT_ESCROW", "Booking Credit (Escrow)"
        RELEASE_TO_AVAILABLE = "RELEASE_TO_AVAILABLE", "Escrow Released to Available"
        DEBIT_REFUND = "DEBIT_REFUND", "Booking Cancellation Refund"
        DEBIT_PAYOUT = "DEBIT_PAYOUT", "Vendor Payout Withdrawal"
        CREDIT_PAYOUT_REVERSAL = "CREDIT_PAYOUT_REVERSAL", "Rejected Payout Reversal"

    wallet = models.ForeignKey(
        VendorWallet, on_delete=models.CASCADE, related_name="transactions"
    )
    booking = models.ForeignKey(
        Booking, on_delete=models.SET_NULL, null=True, blank=True, related_name="wallet_transactions"
    )
    tx_type = models.CharField(max_length=30, choices=TxType.choices)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    description = models.CharField(max_length=255)

    class Meta:
        ordering = ["-created_at"]


class PayoutRequest(TimeStampedModel):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending Admin Review"
        APPROVED = "APPROVED", "Approved"
        PAID = "PAID", "Paid"
        REJECTED = "REJECTED", "Rejected"

    vendor = models.ForeignKey(
        VendorProfile, on_delete=models.CASCADE, related_name="payout_requests"
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    payout_destination = models.CharField(max_length=200)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.PENDING, db_index=True
    )
    utr_reference = models.CharField(max_length=120, blank=True, default="")
    admin_notes = models.TextField(blank=True, default="")
    processed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
