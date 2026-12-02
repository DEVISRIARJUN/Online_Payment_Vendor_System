"""Core abstract models and singleton PlatformSetting for monetization rules."""
import uuid
from decimal import Decimal
from django.db import models


class TimeStampedModel(models.Model):
    """Abstract base model with UUID primary key and audit timestamps."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class PlatformSetting(models.Model):
    """Global platform monetization, fee, and cancellation policy settings."""

    default_commission_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal("10.00")
    )
    pro_commission_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal("6.00")
    )
    convenience_fee_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal("2.00")
    )
    tax_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal("0.00")
    )
    free_cancellation_hours = models.PositiveIntegerField(default=24)
    late_cancellation_refund_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=Decimal("50.00")
    )
    pro_plan_monthly_price = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("999.00")
    )
    featured_boost_price = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("499.00")
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Platform Setting"
        verbose_name_plural = "Platform Settings"

    @classmethod
    def get_solo(cls) -> "PlatformSetting":
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self) -> str:
        return f"Platform Settings (Commission {self.default_commission_percent}%)"
