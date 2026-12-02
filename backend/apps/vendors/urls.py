from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    AdminVendorListView,
    AdminVendorReviewView,
    CategoryViewSet,
    PublicVendorDetailView,
    PublicVendorListView,
    VendorAvailabilityListUpdateView,
    VendorExceptionDeleteView,
    VendorExceptionListCreateView,
    VendorOwnProfileView,
)

router = DefaultRouter()
router.register("categories", CategoryViewSet, basename="category")

urlpatterns = [
    path("", PublicVendorListView.as_view(), name="public-vendor-list"),
    path("me/profile/", VendorOwnProfileView.as_view(), name="vendor-own-profile"),
    path("me/availability/", VendorAvailabilityListUpdateView.as_view(), name="vendor-availability"),
    path("me/exceptions/", VendorExceptionListCreateView.as_view(), name="vendor-exceptions"),
    path("me/exceptions/<uuid:pk>/", VendorExceptionDeleteView.as_view(), name="vendor-exception-delete"),
    path("admin/list/", AdminVendorListView.as_view(), name="admin-vendor-list"),
    path("admin/<uuid:pk>/review/", AdminVendorReviewView.as_view(), name="admin-vendor-review"),
    path("", include(router.urls)),
    path("<slug:slug>/", PublicVendorDetailView.as_view(), name="public-vendor-detail"),
]
