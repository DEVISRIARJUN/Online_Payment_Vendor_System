"""Core serializers for PlatformSetting."""
from rest_framework import serializers
from .models import PlatformSetting


class PlatformSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlatformSetting
        fields = [
            "default_commission_percent",
            "pro_commission_percent",
            "convenience_fee_percent",
            "tax_percent",
            "free_cancellation_hours",
            "late_cancellation_refund_percent",
            "pro_plan_monthly_price",
            "featured_boost_price",
            "updated_at",
        ]
        read_only_fields = ["updated_at"]
