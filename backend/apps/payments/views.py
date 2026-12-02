"""Razorpay Order, Signature Verification, Webhook Listener, Wallet & Payout APIs."""
import json
import uuid
from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.bookings.models import Booking
from apps.core.models import PlatformSetting
from apps.core.permissions import IsAdmin, IsVendor
from apps.vendors.models import VendorProfile
from .models import Payment, PayoutRequest, VendorWallet, WalletTransaction, WebhookEvent
from .serializers import (
    AdminPayoutActionSerializer,
    PaymentSerializer,
    PayoutRequestSerializer,
    VendorWalletSerializer,
    WebhookEventSerializer,
)
from .services import (
    create_razorpay_order_record,
    generate_test_signature,
    mark_payment_captured,
    verify_payment_signature,
    verify_webhook_signature,
)


class CreateRazorpayOrderView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        booking_id = request.data.get("booking_id")
        booking = get_object_or_404(
            Booking.objects.select_related("customer", "service", "vendor"),
            pk=booking_id,
            customer=request.user,
        )

        if booking.status != Booking.Status.PENDING_PAYMENT:
            return Response(
                {"detail": f"Booking cannot be paid in status {booking.status}."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if booking.expires_at and booking.expires_at < timezone.now():
            booking.status = Booking.Status.EXPIRED
            booking.save(update_fields=["status"])
            return Response(
                {"detail": "Booking reservation expired. Please select a slot again."},
                status=status.HTTP_410_GONE,
            )

        existing = Payment.objects.filter(booking=booking).first()
        if existing and existing.status == Payment.Status.CREATED:
            payment = existing
        else:
            payment = create_razorpay_order_record(
                amount=booking.total_amount,
                receipt=booking.booking_reference,
                purpose=Payment.Purpose.BOOKING,
                booking=booking,
            )

        return Response(
            {
                "payment": PaymentSerializer(payment).data,
                "razorpay_key_id": settings.RAZORPAY_KEY_ID or "rzp_test_simulator",
                "amount_paise": int(payment.amount * 100),
                "currency": payment.currency,
                "order_id": payment.razorpay_order_id,
                "is_test_mode": payment.is_test_mode,
                "prefill": {
                    "name": request.user.full_name,
                    "email": request.user.email,
                    "contact": request.user.phone,
                },
            },
            status=status.HTTP_201_CREATED,
        )


class VendorUpgradeOrderView(APIView):
    """Allow vendors to purchase PRO plan or FEATURED boost for monetization."""

    permission_classes = [IsVendor]

    def post(self, request):
        plan_type = request.data.get("purpose", Payment.Purpose.VENDOR_PRO_UPGRADE)
        if plan_type not in [Payment.Purpose.VENDOR_PRO_UPGRADE, Payment.Purpose.VENDOR_FEATURED_BOOST]:
            return Response({"detail": "Invalid upgrade purpose."}, status=400)

        vendor = get_object_or_404(VendorProfile, user=request.user)
        settings_obj = PlatformSetting.get_solo()
        amount = (
            settings_obj.pro_plan_monthly_price
            if plan_type == Payment.Purpose.VENDOR_PRO_UPGRADE
            else settings_obj.featured_boost_price
        )

        payment = create_razorpay_order_record(
            amount=amount,
            receipt=f"UPG-{vendor.slug[:20]}",
            purpose=plan_type,
            vendor=vendor,
        )
        return Response(
            {
                "payment": PaymentSerializer(payment).data,
                "razorpay_key_id": settings.RAZORPAY_KEY_ID or "rzp_test_simulator",
                "amount_paise": int(payment.amount * 100),
                "order_id": payment.razorpay_order_id,
                "is_test_mode": payment.is_test_mode,
            },
            status=status.HTTP_201_CREATED,
        )


class VerifyPaymentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("razorpay_order_id")
        payment_id = request.data.get("razorpay_payment_id")
        signature = request.data.get("razorpay_signature")
        simulate = request.data.get("simulate_success", False)

        payment = get_object_or_404(Payment, razorpay_order_id=order_id)

        if payment.is_test_mode and simulate:
            payment_id = payment_id or f"pay_sim_{uuid.uuid4().hex[:14]}"
            signature = generate_test_signature(order_id, payment_id)

        if not order_id or not payment_id or not signature:
            return Response(
                {"detail": "razorpay_order_id, razorpay_payment_id, and razorpay_signature are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not verify_payment_signature(order_id, payment_id, signature, payment.is_test_mode):
            payment.status = Payment.Status.FAILED
            payment.save(update_fields=["status"])
            return Response({"detail": "Invalid Razorpay payment signature."}, status=400)

        updated = mark_payment_captured(payment, payment_id, signature, method=request.data.get("method", "upi"))
        return Response(
            {
                "status": "verified",
                "payment": PaymentSerializer(updated).data,
                "booking_id": str(updated.booking_id) if updated.booking_id else None,
            }
        )


@method_decorator(csrf_exempt, name="dispatch")
class RazorpayWebhookView(APIView):
    """Idempotent Razorpay webhook endpoint with strict raw-body HMAC verification."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        raw_body = request.body
        signature = request.headers.get("X-Razorpay-Signature", "")
        sig_valid = verify_webhook_signature(raw_body, signature)

        try:
            payload = json.loads(raw_body.decode("utf-8"))
        except Exception:
            return Response({"detail": "Invalid JSON payload."}, status=status.HTTP_400_BAD_REQUEST)

        event_type = payload.get("event", "unknown")
        event_id = request.headers.get("X-Razorpay-Event-Id") or payload.get("id") or f"evt_{uuid.uuid4().hex}"

        if not sig_valid:
            WebhookEvent.objects.get_or_create(
                event_id=event_id,
                defaults={
                    "event_type": event_type,
                    "payload": payload,
                    "signature_valid": False,
                    "processed": False,
                    "error_message": "Signature verification failed",
                },
            )
            return Response({"detail": "Invalid webhook signature."}, status=status.HTTP_400_BAD_REQUEST)

        webhook_obj, created = WebhookEvent.objects.get_or_create(
            event_id=event_id,
            defaults={
                "event_type": event_type,
                "payload": payload,
                "signature_valid": True,
                "processed": False,
            },
        )
        if not created and webhook_obj.processed:
            return Response({"status": "already_processed"}, status=status.HTTP_200_OK)

        try:
            entity = payload.get("payload", {}).get("payment", {}).get("entity", {})
            order_id = entity.get("order_id")
            payment_id = entity.get("id")
            method = entity.get("method", "razorpay")

            if event_type == "payment.captured" and order_id:
                payment = Payment.objects.filter(razorpay_order_id=order_id).first()
                if payment:
                    mark_payment_captured(payment, payment_id or "", method=method)

            elif event_type == "payment.failed" and order_id:
                Payment.objects.filter(razorpay_order_id=order_id).exclude(
                    status=Payment.Status.CAPTURED
                ).update(status=Payment.Status.FAILED)

            webhook_obj.processed = True
            webhook_obj.save(update_fields=["processed"])
        except Exception as exc:
            webhook_obj.error_message = str(exc)
            webhook_obj.save(update_fields=["error_message"])
            return Response({"detail": "Webhook processing error."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({"status": "processed"}, status=status.HTTP_200_OK)


class VendorWalletView(APIView):
    permission_classes = [IsVendor]

    def get(self, request):
        vendor = get_object_or_404(VendorProfile, user=request.user)
        wallet, _ = VendorWallet.objects.get_or_create(vendor=vendor)
        return Response(VendorWalletSerializer(wallet).data)


class VendorPayoutListCreateView(generics.ListCreateAPIView):
    serializer_class = PayoutRequestSerializer
    permission_classes = [IsVendor]

    def get_queryset(self):
        return PayoutRequest.objects.filter(vendor__user=self.request.user)

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        vendor = get_object_or_404(VendorProfile, user=request.user)
        wallet = VendorWallet.objects.select_for_update().get(vendor=vendor)
        amount = Decimal(str(request.data.get("amount", "0")))
        destination = (
            request.data.get("payout_destination") or vendor.payout_upi_or_bank or ""
        ).strip()

        if amount <= 0:
            return Response({"detail": "Payout amount must be greater than 0."}, status=400)
        if amount > wallet.available_balance:
            return Response({"detail": "Insufficient available wallet balance."}, status=400)
        if not destination:
            return Response(
                {"detail": "Please add your UPI ID or Bank Account in Vendor Profile first."},
                status=400,
            )

        wallet.available_balance -= amount
        wallet.save()
        WalletTransaction.objects.create(
            wallet=wallet,
            tx_type=WalletTransaction.TxType.DEBIT_PAYOUT,
            amount=amount,
            description=f"Payout requested to {destination}",
        )
        payout = PayoutRequest.objects.create(
            vendor=vendor,
            amount=amount,
            payout_destination=destination,
        )
        return Response(PayoutRequestSerializer(payout).data, status=status.HTTP_201_CREATED)


class AdminPayoutListView(generics.ListAPIView):
    queryset = PayoutRequest.objects.all().select_related("vendor")
    serializer_class = PayoutRequestSerializer
    permission_classes = [IsAdmin]
    filterset_fields = ["status"]


class AdminPayoutProcessView(APIView):
    permission_classes = [IsAdmin]

    @transaction.atomic
    def patch(self, request, pk):
        payout = get_object_or_404(PayoutRequest.objects.select_for_update(), pk=pk)
        if payout.status != PayoutRequest.Status.PENDING:
            return Response({"detail": "Payout already processed."}, status=400)

        serializer = AdminPayoutActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data["status"]
        payout.status = new_status
        payout.utr_reference = serializer.validated_data["utr_reference"]
        payout.admin_notes = serializer.validated_data["admin_notes"]
        payout.processed_at = timezone.now()
        payout.save()

        wallet = VendorWallet.objects.select_for_update().get(vendor=payout.vendor)
        if new_status == PayoutRequest.Status.PAID:
            wallet.total_withdrawn += payout.amount
            wallet.save()
        elif new_status == PayoutRequest.Status.REJECTED:
            wallet.available_balance += payout.amount
            wallet.save()
            WalletTransaction.objects.create(
                wallet=wallet,
                tx_type=WalletTransaction.TxType.CREDIT_PAYOUT_REVERSAL,
                amount=payout.amount,
                description=f"Rejected payout reversed: {payout.admin_notes}",
            )

        return Response(PayoutRequestSerializer(payout).data)


class AdminWebhookLogListView(generics.ListAPIView):
    queryset = WebhookEvent.objects.all()
    serializer_class = WebhookEventSerializer
    permission_classes = [IsAdmin]
