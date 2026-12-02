"""Review serializers and viewsets."""
from django.db import transaction
from django.db.models import Avg, Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, serializers, status
from rest_framework.response import Response
from apps.bookings.models import Booking
from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source="customer.full_name", read_only=True)
    service_title = serializers.CharField(source="booking.service.title", read_only=True)

    class Meta:
        model = Review
        fields = ["id", "booking", "customer_name", "service_title", "vendor", "rating", "comment", "created_at"]
        read_only_fields = ["id", "customer_name", "service_title", "vendor", "created_at"]


class VendorReviewListView(generics.ListAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        vendor_slug = self.kwargs.get("vendor_slug")
        return Review.objects.filter(vendor__slug=vendor_slug).select_related("customer", "booking__service")


class ReviewCreateView(generics.CreateAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        booking = get_object_or_404(
            Booking, pk=request.data.get("booking"), customer=request.user
        )
        if booking.status != Booking.Status.COMPLETED:
            return Response(
                {"detail": "You can only review a completed booking."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if hasattr(booking, "review"):
            return Response(
                {"detail": "You have already reviewed this booking."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review = serializer.save(customer=request.user, vendor=booking.vendor, booking=booking)

        stats = Review.objects.filter(vendor=booking.vendor).aggregate(
            avg=Avg("rating"), count=Count("id")
        )
        booking.vendor.rating_avg = round(stats["avg"] or 0, 2)
        booking.vendor.total_reviews = stats["count"] or 0
        booking.vendor.save(update_fields=["rating_avg", "total_reviews"])

        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)
