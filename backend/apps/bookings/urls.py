from django.urls import path
from .views import (
    AvailableSlotsView,
    BookingCancelView,
    BookingCompleteView,
    BookingDetailView,
    BookingListCreateView,
)

urlpatterns = [
    path("available-slots/", AvailableSlotsView.as_view(), name="available-slots"),
    path("", BookingListCreateView.as_view(), name="booking-list-create"),
    path("<uuid:pk>/", BookingDetailView.as_view(), name="booking-detail"),
    path("<uuid:pk>/cancel/", BookingCancelView.as_view(), name="booking-cancel"),
    path("<uuid:pk>/complete/", BookingCompleteView.as_view(), name="booking-complete"),
]
