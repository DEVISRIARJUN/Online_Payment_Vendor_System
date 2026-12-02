from django.contrib import admin
from .models import AvailabilityException, Category, VendorAvailability, VendorProfile


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_active")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(VendorProfile)
class VendorProfileAdmin(admin.ModelAdmin):
    list_display = ("business_name", "user", "verification_status", "subscription_tier", "is_featured", "rating_avg")
    list_filter = ("verification_status", "subscription_tier", "is_featured")
    search_fields = ("business_name", "user__email", "city")


admin.site.register(VendorAvailability)
admin.site.register(AvailabilityException)
