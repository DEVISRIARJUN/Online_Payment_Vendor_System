from django.contrib import admin
from .models import Service


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ("title", "vendor", "price", "duration_minutes", "service_mode", "is_active")
    list_filter = ("service_mode", "is_active", "category")
    search_fields = ("title", "vendor__business_name")
