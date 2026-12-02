from django.urls import path
from .views import (
    PublicServiceDetailView,
    PublicServiceListView,
    VendorServiceDetailView,
    VendorServiceListCreateView,
)

urlpatterns = [
    path("", PublicServiceListView.as_view(), name="public-service-list"),
    path("my/", VendorServiceListCreateView.as_view(), name="vendor-service-list-create"),
    path("my/<uuid:pk>/", VendorServiceDetailView.as_view(), name="vendor-service-detail"),
    path("<uuid:pk>/", PublicServiceDetailView.as_view(), name="public-service-detail"),
]
