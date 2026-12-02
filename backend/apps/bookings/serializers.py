"""Serializers for Booking creation, listing, and cancellation."""
from datetime import datetime
from rest_framework import serializers
from apps.services.models import Service
from .models import Booking


class BookingSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source="customer.full_name", read_only=True)
    customer_email = serializers.EmailField(source="customer.email", read_only=True)
    vendor_name = serializers.CharField(source="vendor.business_name", read_only=True)
    vendor_slug = serializers.CharField(source="vendor.slug", read_only=True)
    service_title = serializers.CharField(source="service.title", read_only=True)
    service_duration = serializers.IntegerField(source="service.duration_minutes", read_only=True)
    payment_status = serializers.SerializerMethodField()
    has_review = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            "id",
            "booking_reference",
            "customer",
            "customer_name",
            "customer_email",
            "vendor",
            "vendor_name",
            "vendor_slug",
            "service",
            "service_title",
            "service_duration",
            "booking_date",
            "start_time",
            "end_time",
            "service_mode",
            "notes",
            "status",
            "expires_at",
            "service_amount",
            "convenience_fee",
            "tax_amount",
            "total_amount",
            "commission_rate_applied",
            "platform_commission",
            "vendor_earning",
            "cancelled_by",
            "cancellation_reason",
            "cancelled_at",
            "completed_at",
            "escrow_released",
            "payment_status",
            "has_review",
            "created_at",
        ]
        read_only_fields = fields

    def get_payment_status(self, obj):
        payment = getattr(obj, "payment", None)
        return payment.status if payment else None

    def get_has_review(self, obj):
        return hasattr(obj, "review")


class BookingCreateSerializer(serializers.Serializer):
    service_id = serializers.UUIDField()
    booking_date = serializers.DateField()
    start_time = serializers.TimeField(format="%H:%M", input_formats=["%H:%M", "%H:%M:%S"])
    service_mode = serializers.ChoiceField(
        choices=["ONLINE", "IN_PERSON"], required=False, default="ONLINE"
    )
    notes = serializers.CharField(required=False, allow_blank=True, default="")

    def validate(self, attrs):
        try:
            service = Service.objects.select_related("vendor", "vendor__user").get(
                pk=attrs["service_id"],
                is_active=True,
                vendor__verification_status="APPROVED",
            )
        except Service.DoesNotExist:
            raise serializers.ValidationError({"service_id": "Service not found or unavailable."})

        request = self.context.get("request")
        if request and service.vendor.user_id == request.user.id:
            raise serializers.ValidationError("Vendors cannot book their own services.")

        if service.service_mode != "BOTH" and attrs["service_mode"] != service.service_mode:
            attrs["service_mode"] = service.service_mode

        attrs["service"] = service
        return attrs


class BookingCancelSerializer(serializers.Serializer):
    reason = serializers.CharField(required=False, allow_blank=True, default="Cancelled by user")
