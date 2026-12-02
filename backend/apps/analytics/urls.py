from django.urls import path
from .views import AdminOverviewStatsView, VendorOverviewStatsView

urlpatterns = [
    path("admin/", AdminOverviewStatsView.as_view(), name="admin-analytics"),
    path("vendor/", VendorOverviewStatsView.as_view(), name="vendor-analytics"),
]
