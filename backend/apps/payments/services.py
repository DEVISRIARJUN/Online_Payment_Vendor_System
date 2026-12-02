"""Razorpay client wrapper, HMAC signature verification, escrow wallet, and refund engine."""
from datetime import datetime
from decimal import Decimal, ROUND_HALF_UP
import hashlib
import hmac
import uuid

import razorpay
from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.bookings.models import Booking
from apps.core.models import PlatformSetting
from apps.vendors.models import VendorProfile
from .models import Payment, Refund, VendorWallet, WalletTransaction


def has_live_razorpay_keys() -> bool:
    return bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET)


def get_razorpay_client():
    if not has_live_razorpay_keys():
        return None
    return razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))


def create_razorpay_order_record(
    amount: Decimal,
    receipt: str,
    purpose: str,
    booking: Booking | None = None,
    vendor: VendorProfile | None = None,
) -> Payment:
    """Create a Razorpay order (or deterministic test-mode order) and persist Payment."""
    paise = int((amount * Decimal("100")).quantize(Decimal("1"), rounding=ROUND_HALF_UP))
    client = get_razorpay_client()

    if client:
        order = client.order.create(
            {
                "amount": paise,
                "currency": "INR",
                "receipt": receipt[:40],
                "payment_capture": 1,
            }
        )
        order_id = order["id"]
        is_test = False
        raw = order
    else:
        order_id = f"order_sim_{uuid.uuid4().hex[:14]}"
        is_test = True
        raw = {"id": order_id, "amount": paise, "currency": "INR", "simulator": True}

    return Payment.objects.create(
        purpose=purpose,
        booking=booking,
        vendor=vendor,
        razorpay_order_id=order_id,
        amount=amount,
        currency="INR",
        status=Payment.Status.CREATED,
        is_test_mode=is_test,
        raw_response=raw,
    )


def verify_payment_signature(order_id: str, payment_id: str, signature: str, is_test_mode: bool) -> bool:
    """Verify Razorpay Checkout HMAC-SHA256 signature."""
    secret = (
        settings.RAZORPAY_KEY_SECRET
        if (has_live_razorpay_keys() and not is_test_mode)
        else settings.RAZORPAY_WEBHOOK_SECRET
    )
    payload = f"{order_id}|{payment_id}".encode("utf-8")
    expected = hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def generate_test_signature(order_id: str, payment_id: str) -> str:
    """Helper used exclusively for test-mode simulator confirmation."""
    payload = f"{order_id}|{payment_id}".encode("utf-8")
    return hmac.new(
        settings.RAZORPAY_WEBHOOK_SECRET.encode("utf-8"), payload, hashlib.sha256
    ).hexdigest()


def verify_webhook_signature(raw_body: bytes, received_signature: str) -> bool:
    """Verify Razorpay webhook X-Razorpay-Signature header against raw HTTP body."""
    if not received_signature or not settings.RAZORPAY_WEBHOOK_SECRET:
        return False
    expected = hmac.new(
        settings.RAZORPAY_WEBHOOK_SECRET.encode("utf-8"), raw_body, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, received_signature)


@transaction.atomic
def mark_payment_captured(
    payment: Payment, razorpay_payment_id: str, signature: str = "", method: str = "razorpay"
) -> Payment:
    """Idempotently confirm booking or vendor upgrade and credit vendor escrow wallet."""
    payment = Payment.objects.select_for_update().get(pk=payment.pk)
    if payment.status == Payment.Status.CAPTURED:
        return payment

    payment.razorpay_payment_id = razorpay_payment_id
    if signature:
        payment.razorpay_signature = signature
    payment.payment_method = method or "razorpay"
    payment.status = Payment.Status.CAPTURED
    payment.paid_at = timezone.now()
    payment.save()

    if payment.purpose == Payment.Purpose.BOOKING and payment.booking:
        booking = Booking.objects.select_for_update().get(pk=payment.booking.pk)
        if booking.status in [Booking.Status.PENDING_PAYMENT, Booking.Status.EXPIRED]:
            booking.status = Booking.Status.CONFIRMED
            booking.save()

            wallet, _ = VendorWallet.objects.select_for_update().get_or_create(
                vendor=booking.vendor
            )
            wallet.pending_balance += booking.vendor_earning
            wallet.total_earned += booking.vendor_earning
            wallet.save()

            WalletTransaction.objects.create(
                wallet=wallet,
                booking=booking,
                tx_type=WalletTransaction.TxType.CREDIT_ESCROW,
                amount=booking.vendor_earning,
                description=f"Escrow credit for booking {booking.booking_reference}",
            )

            from apps.notifications.tasks import send_booking_confirmed_email
            send_booking_confirmed_email.delay(str(booking.id))

    elif payment.purpose == Payment.Purpose.VENDOR_PRO_UPGRADE and payment.vendor:
        vendor = VendorProfile.objects.select_for_update().get(pk=payment.vendor.pk)
        vendor.subscription_tier = VendorProfile.SubscriptionTier.PRO
        vendor.is_featured = True
        vendor.save()

    elif payment.purpose == Payment.Purpose.VENDOR_FEATURED_BOOST and payment.vendor:
        vendor = VendorProfile.objects.select_for_update().get(pk=payment.vendor.pk)
        vendor.is_featured = True
        vendor.save()

    return payment


@transaction.atomic
def release_booking_escrow_to_vendor(booking: Booking) -> None:
    """Move vendor earning from pending_balance to available_balance upon completion."""
    if booking.escrow_released:
        return
    wallet, _ = VendorWallet.objects.select_for_update().get_or_create(vendor=booking.vendor)
    release_amt = min(wallet.pending_balance, booking.vendor_earning)
    if release_amt > 0:
        wallet.pending_balance -= release_amt
        wallet.available_balance += release_amt
        wallet.save()
        WalletTransaction.objects.create(
            wallet=wallet,
            booking=booking,
            tx_type=WalletTransaction.TxType.RELEASE_TO_AVAILABLE,
            amount=release_amt,
            description=f"Escrow released for completed booking {booking.booking_reference}",
        )
    booking.escrow_released = True
    booking.save(update_fields=["escrow_released"])


@transaction.atomic
def process_booking_cancellation_refund(booking: Booking, cancelled_by: str, reason: str) -> dict | None:
    """Calculate refund policy, issue Razorpay refund, and adjust vendor escrow wallet."""
    payment = Payment.objects.filter(booking=booking, status=Payment.Status.CAPTURED).first()
    if not payment:
        return None

    settings_obj = PlatformSetting.get_solo()
    now = timezone.localtime()
    slot_start_dt = timezone.make_aware(datetime.combine(booking.booking_date, booking.start_time))
    hours_before = (slot_start_dt - now).total_seconds() / 3600

    if cancelled_by in ["VENDOR", "ADMIN"] or hours_before >= settings_obj.free_cancellation_hours:
        refund_percent = Decimal("100.00")
    else:
        refund_percent = settings_obj.late_cancellation_refund_percent

    refund_amount = (
        booking.total_amount * refund_percent / Decimal("100")
    ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    if refund_amount <= 0:
        return {"refund_amount": "0.00", "refund_percent": "0.00", "status": "NO_REFUND"}

    client = get_razorpay_client()
    rzp_refund_id = f"rfnd_sim_{uuid.uuid4().hex[:12]}"
    refund_status = Refund.Status.PROCESSED

    if client and not payment.is_test_mode and payment.razorpay_payment_id:
        paise = int((refund_amount * Decimal("100")).quantize(Decimal("1")))
        rzp_res = client.payment.refund(payment.razorpay_payment_id, {"amount": paise})
        rzp_refund_id = rzp_res.get("id", rzp_refund_id)

    refund = Refund.objects.create(
        payment=payment,
        booking=booking,
        razorpay_refund_id=rzp_refund_id,
        amount=refund_amount,
        status=refund_status,
        reason=reason,
    )

    if refund_percent == Decimal("100.00"):
        payment.status = Payment.Status.REFUNDED
        payment.save(update_fields=["status"])

    # Debit vendor escrow proportionally
    wallet, _ = VendorWallet.objects.select_for_update().get_or_create(vendor=booking.vendor)
    debit_amt = (
        booking.vendor_earning * refund_percent / Decimal("100")
    ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    if not booking.escrow_released and debit_amt > 0:
        actual_debit = min(wallet.pending_balance, debit_amt)
        wallet.pending_balance -= actual_debit
        wallet.total_earned = max(Decimal("0.00"), wallet.total_earned - actual_debit)
        wallet.save()
        WalletTransaction.objects.create(
            wallet=wallet,
            booking=booking,
            tx_type=WalletTransaction.TxType.DEBIT_REFUND,
            amount=actual_debit,
            description=f"Refund deduction ({refund_percent}%) for {booking.booking_reference}",
        )

    return {
        "refund_id": str(refund.id),
        "razorpay_refund_id": rzp_refund_id,
        "refund_amount": str(refund_amount),
        "refund_percent": str(refund_percent),
        "status": refund.status,
    }
