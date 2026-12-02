"""Public discovery and Vendor CRUD endpoints for Services."""
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions
from apps.core.permissions import IsVendor
from apps.vendors.models import VendorProfile
from .models import Service
from .serializers import ServiceFilter, ServiceSerializer


class PublicServiceListView(generics.ListAPIView):
    queryset = Service.objects.filter(
        is_active=True,
        vendor__verification_status=VendorProfile.VerificationStatus.APPROVED,
    ).select_related("vendor", "category")
    serializer_class = ServiceSerializer
    permission_classes = [permissions.AllowAny]
    filterset_class = ServiceFilter
    search_fields = ["title", "description", "vendor__business_name", "vendor__city", "category__name"]
    ordering_fields = ["price", "created_at", "vendor__rating_avg", "vendor__is_featured"]


class PublicServiceDetailView(generics.RetrieveAPIView):
    queryset = Service.objects.filter(
        is_active=True,
        vendor__verification_status=VendorProfile.VerificationStatus.APPROVED,
    ).select_related("vendor", "category")
    serializer_class = ServiceSerializer
    permission_classes = [permissions.AllowAny]


class VendorServiceListCreateView(generics.ListCreateAPIView):
    serializer_class = ServiceSerializer
    permission_classes = [IsVendor]

    def get_queryset(self):
        return Service.objects.filter(vendor__user=self.request.user).select_related("vendor", "category")

    def perform_create(self, serializer):
        profile = get_object_or_404(VendorProfile, user=self.request.user)
        category = serializer.validated_data.get("category") or profile.category
        serializer.save(vendor=profile, category=category)


class VendorServiceDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ServiceSerializer
    permission_classes = [IsVendor]

    def get_queryset(self):
        return Service.objects.filter(vendor__user=self.request.user).select_related("vendor", "category")
