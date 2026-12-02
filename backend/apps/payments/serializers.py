"""Serializers for Payments, Wallets, PayoutRequests, and Webhooks."""
from rest_framework import serializers
from .models import Payment, PayoutRequest, Refund, VendorWallet, WalletTransaction, WebhookEvent


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = [
            "id",
            "purpose",
            "booking",
            "vendor",
            "razorpay_order_id",
            "razorpay_payment_id",
            "amount",
            "currency",
            "status",
            "payment_method",
            "is_test_mode",
            "paid_at",
            "created_at",
        ]


class WalletTransactionSerializer(serializers.ModelSerializer):
    booking_reference = serializers.CharField(
        source="booking.booking_reference", read_only=True, default=""
    )

    class Meta:
        model = WalletTransaction
        fields = ["id", "tx_type", "amount", "description", "booking_reference", "created_at"]


class VendorWalletSerializer(serializers.ModelSerializer):
    transactions = WalletTransactionSerializer(many=True, read_only=True)

    class Meta:
        model = VendorWallet
        fields = [
            "id",
            "pending_balance",
            "available_balance",
            "total_earned",
            "total_withdrawn",
            "transactions",
        ]


class PayoutRequestSerializer(serializers.ModelSerializer):
    vendor_name = serializers.CharField(source="vendor.business_name", read_only=True)

    class Meta:
        model = PayoutRequest
        fields = [
            "id",
            "vendor",
            "vendor_name",
            "amount",
            "payout_destination",
            "status",
            "utr_reference",
            "admin_notes",
            "processed_at",
            "created_at",
        ]
        read_only_fields = ["id", "vendor", "vendor_name", "status", "utr_reference", "admin_notes", "processed_at", "created_at"]


class AdminPayoutActionSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=["PAID", "REJECTED"])
    utr_reference = serializers.CharField(required=False, allow_blank=True, default="")
    admin_notes = serializers.CharField(required=False, allow_blank=True, default="")


class WebhookEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = WebhookEvent
        fields = ["id", "event_id", "event_type", "signature_valid", "processed", "error_message", "created_at"]
