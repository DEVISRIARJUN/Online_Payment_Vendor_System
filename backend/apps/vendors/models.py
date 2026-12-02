"""Vendor profile, KYC verification, weekly availability, and date overrides."""
from django.conf import settings
from django.db import models
from apps.core.models import TimeStampedModel


class Category(TimeStampedModel):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True)
    icon_name = models.CharField(max_length=50, default="Briefcase")
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name_plural = "Categories"
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class VendorProfile(TimeStampedModel):
    class VerificationStatus(models.TextChoices):
        PENDING = "PENDING", "Pending Review"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"
        SUSPENDED = "SUSPENDED", "Suspended"

    class SubscriptionTier(models.TextChoices):
        FREE = "FREE", "Starter (Free)"
        PRO = "PRO", "Pro Partner"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="vendor_profile"
    )
    business_name = models.CharField(max_length=180)
    slug = models.SlugField(max_length=200, unique=True, db_index=True)
    tagline = models.CharField(max_length=220, blank=True, default="")
    bio = models.TextField(blank=True, default="")
    category = models.ForeignKey(
        Category, on_delete=models.SET_NULL, null=True, blank=True, related_name="vendors"
    )
    city = models.CharField(max_length=100, blank=True, default="")
    address = models.TextField(blank=True, default="")
    is_remote_available = models.BooleanField(default=True)
    cover_image_url = models.URLField(blank=True, default="")
    logo_url = models.URLField(blank=True, default="")
    kyc_document_url = models.URLField(blank=True, default="")
    payout_upi_or_bank = models.CharField(max_length=200, blank=True, default="")
    verification_status = models.CharField(
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.PENDING,
        db_index=True,
    )
    subscription_tier = models.CharField(
        max_length=20, choices=SubscriptionTier.choices, default=SubscriptionTier.FREE
    )
    is_featured = models.BooleanField(default=False, db_index=True)
    commission_rate_override = models.DecimalField(
        max_digits=5, decimal_places=2, null=True, blank=True
    )
    rating_avg = models.DecimalField(max_digits=3, decimal_places=2, default=0.00)
    total_reviews = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-is_featured", "-rating_avg", "-created_at"]

    def __str__(self) -> str:
        return f"{self.business_name} ({self.verification_status})"


class VendorAvailability(TimeStampedModel):
    """Recurring weekly working hours for a vendor."""

    DAY_CHOICES = [
        (0, "Monday"),
        (1, "Tuesday"),
        (2, "Wednesday"),
        (3, "Thursday"),
        (4, "Friday"),
        (5, "Saturday"),
        (6, "Sunday"),
    ]

    vendor = models.ForeignKey(
        VendorProfile, on_delete=models.CASCADE, related_name="weekly_availability"
    )
    day_of_week = models.PositiveSmallIntegerField(choices=DAY_CHOICES)
    start_time = models.TimeField()
    end_time = models.TimeField()
    is_available = models.BooleanField(default=True)

    class Meta:
        ordering = ["day_of_week", "start_time"]
        unique_together = ("vendor", "day_of_week", "start_time")

    def __str__(self) -> str:
        return f"{self.vendor.business_name} - Day {self.day_of_week} ({self.start_time}-{self.end_time})"


class AvailabilityException(TimeStampedModel):
    """Specific date holiday block or custom operating hours."""

    vendor = models.ForeignKey(
        VendorProfile, on_delete=models.CASCADE, related_name="availability_exceptions"
    )
    date = models.DateField(db_index=True)
    is_closed = models.BooleanField(default=True)
    custom_start_time = models.TimeField(null=True, blank=True)
    custom_end_time = models.TimeField(null=True, blank=True)
    reason = models.CharField(max_length=200, blank=True, default="")

    class Meta:
        ordering = ["date"]
        unique_together = ("vendor", "date")

    def __str__(self) -> str:
        return f"{self.vendor.business_name} - {self.date} ({'Closed' if self.is_closed else 'Custom'})"
