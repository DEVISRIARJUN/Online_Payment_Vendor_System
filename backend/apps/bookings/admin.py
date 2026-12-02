from django.contrib import admin
from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        "booking_reference",
        "customer",
        "vendor",
        "service",
        "booking_date",
        "start_time",
        "status",
        "total_amount",
        "platform_commission",
    )
    list_filter = ("status", "booking_date")
    search_fields = ("booking_reference", "customer__email", "vendor__business_name")
