"""Service listings offered by approved vendors."""
from django.db import models
from apps.core.models import TimeStampedModel
from apps.vendors.models import Category, VendorProfile


class Service(TimeStampedModel):
    class ServiceMode(models.TextChoices):
        ONLINE = "ONLINE", "Online / Video"
        IN_PERSON = "IN_PERSON", "In-Person"
        BOTH = "BOTH", "Online or In-Person"

    vendor = models.ForeignKey(VendorProfile, on_delete=models.CASCADE, related_name="services")
    category = models.ForeignKey(
        Category, on_delete=models.SET_NULL, null=True, blank=True, related_name="services"
    )
    title = models.CharField(max_length=180)
    description = models.TextField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    duration_minutes = models.PositiveIntegerField(default=60)
    buffer_minutes = models.PositiveIntegerField(default=15)
    service_mode = models.CharField(
        max_length=20, choices=ServiceMode.choices, default=ServiceMode.ONLINE
    )
    image_url = models.URLField(max_length=1000, blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["-vendor__is_featured", "-vendor__rating_avg", "-created_at"]

    def __str__(self) -> str:
        return f"{self.title} — {self.vendor.business_name} (₹{self.price})"
