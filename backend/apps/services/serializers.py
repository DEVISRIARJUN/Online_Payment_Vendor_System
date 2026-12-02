"""Serializers and filters for Service listings."""
import django_filters
from rest_framework import serializers
from .models import Service


class ServiceSerializer(serializers.ModelSerializer):
    vendor_name = serializers.CharField(source="vendor.business_name", read_only=True)
    vendor_slug = serializers.CharField(source="vendor.slug", read_only=True)
    vendor_city = serializers.CharField(source="vendor.city", read_only=True)
    vendor_rating = serializers.DecimalField(
        source="vendor.rating_avg", max_digits=3, decimal_places=2, read_only=True
    )
    vendor_reviews = serializers.IntegerField(source="vendor.total_reviews", read_only=True)
    vendor_is_featured = serializers.BooleanField(source="vendor.is_featured", read_only=True)
    vendor_subscription_tier = serializers.CharField(
        source="vendor.subscription_tier", read_only=True
    )
    category_name = serializers.CharField(source="category.name", read_only=True, default="")
    category_slug = serializers.CharField(source="category.slug", read_only=True, default="")

    class Meta:
        model = Service
        fields = [
            "id",
            "vendor",
            "vendor_name",
            "vendor_slug",
            "vendor_city",
            "vendor_rating",
            "vendor_reviews",
            "vendor_is_featured",
            "vendor_subscription_tier",
            "category",
            "category_name",
            "category_slug",
            "title",
            "description",
            "price",
            "duration_minutes",
            "buffer_minutes",
            "service_mode",
            "image_url",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "vendor", "created_at"]

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("Service price must be greater than zero.")
        return value

    def validate_duration_minutes(self, value):
        if value < 5 or value > 480:
            raise serializers.ValidationError("Duration must be between 5 and 480 minutes.")
        return value

    def to_internal_value(self, data):
        mutable = data.copy() if hasattr(data, "copy") else dict(data)
        img = (mutable.get("image_url") or "").strip()
        if img and not img.startswith(("http://", "https://")):
            mutable["image_url"] = f"https://{img}"
        if mutable.get("category") == "":
            mutable["category"] = None
        return super().to_internal_value(mutable)


class ServiceFilter(django_filters.FilterSet):
    min_price = django_filters.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="price", lookup_expr="lte")
    category = django_filters.CharFilter(field_name="category__slug")
    vendor = django_filters.CharFilter(field_name="vendor__slug")
    city = django_filters.CharFilter(field_name="vendor__city", lookup_expr="icontains")

    class Meta:
        model = Service
        fields = ["category", "vendor", "service_mode", "city", "min_price", "max_price"]
