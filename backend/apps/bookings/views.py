"""Booking availability, atomic reservation, cancellation, and completion views."""
from datetime import datetime, timedelta
from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.services.models import Service
from apps.vendors.models import VendorProfile
from .models import Booking
from .serializers import BookingCancelSerializer, BookingCreateSerializer, BookingSerializer
from .slot_engine import calculate_booking_pricing, get_available_slots


class AvailableSlotsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        service_id = request.query_params.get("service_id")
        date_str = request.query_params.get("date")
        if not service_id or not date_str:
            return Response(
                {"detail": "Both service_id and date (YYYY-MM-DD) are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            return Response({"detail": "Invalid date format. Use YYYY-MM-DD."}, status=400)

        service = get_object_or_404(
            Service.objects.select_related("vendor"),
            pk=service_id,
            is_active=True,
            vendor__verification_status=VendorProfile.VerificationStatus.APPROVED,
        )
        slots = get_available_slots(service.vendor, service, target_date)
        pricing = calculate_booking_pricing(service.vendor, service)
        return Response(
            {
                "service_id": str(service.id),
                "vendor_id": str(service.vendor.id),
                "date": date_str,
                "duration_minutes": service.duration_minutes,
                "slots": slots,
                "pricing": {k: str(v) for k, v in pricing.items()},
            }
        )


class BookingListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ["status", "booking_date"]
    search_fields = ["booking_reference", "service__title", "vendor__business_name", "customer__full_name"]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return BookingCreateSerializer
        return BookingSerializer

    def get_queryset(self):
        user = self.request.user
        base_qs = Booking.objects.select_related("customer", "vendor", "service", "payment")
        if user.role == "ADMIN" or user.is_superuser:
            return base_qs
        if user.role == "VENDOR":
            return base_qs.filter(vendor__user=user)
        return base_qs.filter(customer=user)

    def create(self, request, *args, **kwargs):
        serializer = BookingCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        service = serializer.validated_data["service"]
        booking_date = serializer.validated_data["booking_date"]
        start_time = serializer.validated_data["start_time"]
        service_mode = serializer.validated_data["service_mode"]
        notes = serializer.validated_data["notes"]

        lock_key = f"slot_lock:{service.vendor.id}:{booking_date}:{start_time.strftime('%H:%M')}"
        if not cache.add(lock_key, "1", timeout=15):
            return Response(
                {"detail": "This time slot is currently being reserved by another customer. Please try again."},
                status=status.HTTP_409_CONFLICT,
            )

        try:
            with transaction.atomic():
                # Lock vendor row to serialize concurrent reservations for this vendor
                vendor = VendorProfile.objects.select_for_update().get(pk=service.vendor.id)
                available = get_available_slots(vendor, service, booking_date)
                requested_str = start_time.strftime("%H:%M")
                matched = next((s for s in available if s["start_time"] == requested_str), None)
                if not matched:
                    return Response(
                        {"detail": "Selected slot is no longer available. Please pick another time."},
                        status=status.HTTP_409_CONFLICT,
                    )

                end_time = datetime.strptime(matched["end_time"], "%H:%M").time()
                pricing = calculate_booking_pricing(vendor, service)
                hold_minutes = getattr(settings, "BOOKING_HOLD_MINUTES", 10)

                booking = Booking.objects.create(
                    customer=request.user,
                    vendor=vendor,
                    service=service,
                    booking_date=booking_date,
                    start_time=start_time,
                    end_time=end_time,
                    service_mode=service_mode,
                    notes=notes,
                    status=Booking.Status.PENDING_PAYMENT,
                    expires_at=timezone.now() + timedelta(minutes=hold_minutes),
                    **pricing,
                )
        finally:
            cache.delete(lock_key)

        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class BookingDetailView(generics.RetrieveAPIView):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Booking.objects.select_related("customer", "vendor", "service", "payment")
        if user.role == "ADMIN" or user.is_superuser:
            return qs
        if user.role == "VENDOR":
            return qs.filter(vendor__user=user)
        return qs.filter(customer=user)


class BookingCancelView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        from apps.payments.services import process_booking_cancellation_refund

        booking = get_object_or_404(
            Booking.objects.select_for_update().select_related("vendor", "customer"), pk=pk
        )
        user = request.user
        is_allowed = (
            user.role == "ADMIN"
            or user.is_superuser
            or booking.customer_id == user.id
            or booking.vendor.user_id == user.id
        )
        if not is_allowed:
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)

        if booking.status in [Booking.Status.CANCELLED, Booking.Status.COMPLETED, Booking.Status.EXPIRED]:
            return Response(
                {"detail": f"Cannot cancel a booking with status {booking.status}."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = BookingCancelSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        reason = serializer.validated_data["reason"]

        refund_info = None
        if booking.status == Booking.Status.CONFIRMED:
            refund_info = process_booking_cancellation_refund(
                booking=booking, cancelled_by=user.role, reason=reason
            )

        booking.status = Booking.Status.CANCELLED
        booking.cancelled_by = user.role
        booking.cancellation_reason = reason
        booking.cancelled_at = timezone.now()
        booking.save()

        from apps.notifications.tasks import send_booking_cancelled_email
        send_booking_cancelled_email.delay(str(booking.id))

        return Response(
            {
                "booking": BookingSerializer(booking).data,
                "refund": refund_info,
            }
        )


class BookingCompleteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        from apps.payments.services import release_booking_escrow_to_vendor

        booking = get_object_or_404(
            Booking.objects.select_for_update().select_related("vendor"), pk=pk
        )
        user = request.user
        if not (user.role == "ADMIN" or user.is_superuser or booking.vendor.user_id == user.id):
            return Response({"detail": "Only the vendor or admin can complete a booking."}, status=403)

        if booking.status != Booking.Status.CONFIRMED:
            return Response(
                {"detail": "Only CONFIRMED bookings can be marked as completed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        booking.status = Booking.Status.COMPLETED
        booking.completed_at = timezone.now()
        booking.save()

        release_booking_escrow_to_vendor(booking)
        return Response(BookingSerializer(booking).data)
