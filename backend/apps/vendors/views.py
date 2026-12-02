"""Views for Categories, Public Vendors, Vendor Studio, and Admin Approvals."""
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import IsAdmin, IsVendor
from .models import AvailabilityException, Category, VendorAvailability, VendorProfile
from .serializers import (
    AdminVendorReviewSerializer,
    AvailabilityExceptionSerializer,
    CategorySerializer,
    VendorAvailabilitySerializer,
    VendorPrivateSerializer,
    VendorPublicSerializer,
)


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.filter(is_active=True)
    serializer_class = CategorySerializer
    pagination_class = None

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [permissions.AllowAny()]
        return [IsAdmin()]


class PublicVendorListView(generics.ListAPIView):
    queryset = (
        VendorProfile.objects.filter(verification_status=VendorProfile.VerificationStatus.APPROVED)
        .select_related("category", "user")
        .prefetch_related("weekly_availability")
    )
    serializer_class = VendorPublicSerializer
    permission_classes = [permissions.AllowAny]
    filterset_fields = ["category__slug", "city", "is_remote_available", "is_featured"]
    search_fields = ["business_name", "tagline", "bio", "city", "category__name"]
    ordering_fields = ["rating_avg", "total_reviews", "created_at", "is_featured"]


class PublicVendorDetailView(generics.RetrieveAPIView):
    queryset = (
        VendorProfile.objects.filter(verification_status=VendorProfile.VerificationStatus.APPROVED)
        .select_related("category", "user")
        .prefetch_related("weekly_availability")
    )
    serializer_class = VendorPublicSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"


class VendorOwnProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = VendorPrivateSerializer
    permission_classes = [IsVendor]

    def get_object(self):
        return get_object_or_404(VendorProfile, user=self.request.user)


class VendorAvailabilityListUpdateView(APIView):
    permission_classes = [IsVendor]

    def get(self, request):
        profile = get_object_or_404(VendorProfile, user=request.user)
        qs = profile.weekly_availability.all()
        return Response(VendorAvailabilitySerializer(qs, many=True).data)

    @transaction.atomic
    def put(self, request):
        """Replace full weekly schedule with a list of day availability blocks."""
        profile = get_object_or_404(VendorProfile, user=request.user)
        items = request.data if isinstance(request.data, list) else request.data.get("schedule", [])
        serializer = VendorAvailabilitySerializer(data=items, many=True)
        serializer.is_valid(raise_exception=True)
        profile.weekly_availability.all().delete()
        objs = [VendorAvailability(vendor=profile, **item) for item in serializer.validated_data]
        VendorAvailability.objects.bulk_create(objs)
        return Response(
            VendorAvailabilitySerializer(profile.weekly_availability.all(), many=True).data,
            status=status.HTTP_200_OK,
        )


class VendorExceptionListCreateView(generics.ListCreateAPIView):
    serializer_class = AvailabilityExceptionSerializer
    permission_classes = [IsVendor]
    pagination_class = None

    def get_queryset(self):
        return AvailabilityException.objects.filter(vendor__user=self.request.user)

    def perform_create(self, serializer):
        profile = get_object_or_404(VendorProfile, user=self.request.user)
        AvailabilityException.objects.filter(vendor=profile, date=serializer.validated_data["date"]).delete()
        serializer.save(vendor=profile)


class VendorExceptionDeleteView(generics.DestroyAPIView):
    permission_classes = [IsVendor]

    def get_queryset(self):
        return AvailabilityException.objects.filter(vendor__user=self.request.user)


class AdminVendorListView(generics.ListAPIView):
    queryset = VendorProfile.objects.all().select_related("category", "user")
    serializer_class = VendorPrivateSerializer
    permission_classes = [IsAdmin]
    filterset_fields = ["verification_status", "subscription_tier", "is_featured"]
    search_fields = ["business_name", "user__email", "city"]


class AdminVendorReviewView(generics.UpdateAPIView):
    queryset = VendorProfile.objects.all()
    serializer_class = AdminVendorReviewSerializer
    permission_classes = [IsAdmin]
