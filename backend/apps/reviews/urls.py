from django.urls import path
from .views import ReviewCreateView, VendorReviewListView

urlpatterns = [
    path("", ReviewCreateView.as_view(), name="review-create"),
    path("vendor/<slug:vendor_slug>/", VendorReviewListView.as_view(), name="vendor-reviews"),
]
