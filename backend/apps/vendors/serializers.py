"""Serializers for Categories, VendorProfile, Availability, and Exceptions."""
from rest_framework import serializers
from .models import AvailabilityException, Category, VendorAvailability, VendorProfile


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug", "icon_name", "description", "is_active"]
        read_only_fields = ["id"]


class VendorAvailabilitySerializer(serializers.ModelSerializer):
    day_name = serializers.CharField(source="get_day_of_week_display", read_only=True)

    class Meta:
        model = VendorAvailability
        fields = ["id", "day_of_week", "day_name", "start_time", "end_time", "is_available"]
        read_only_fields = ["id", "day_name"]

    def validate(self, attrs):
        start = attrs.get("start_time")
        end = attrs.get("end_time")
        if start and end and start >= end:
            raise serializers.ValidationError("end_time must be later than start_time.")
        return attrs


class AvailabilityExceptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AvailabilityException
        fields = ["id", "date", "is_closed", "custom_start_time", "custom_end_time", "reason"]
        read_only_fields = ["id"]

    def validate(self, attrs):
        if not attrs.get("is_closed", True):
            s = attrs.get("custom_start_time")
            e = attrs.get("custom_end_time")
            if not s or not e or s >= e:
                raise serializers.ValidationError(
                    "Provide valid custom_start_time and custom_end_time when not closed."
                )
        return attrs


class VendorPublicSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True, default="")
    owner_name = serializers.CharField(source="user.full_name", read_only=True)
    weekly_availability = VendorAvailabilitySerializer(many=True, read_only=True)

    class Meta:
        model = VendorProfile
        fields = [
            "id",
            "business_name",
            "slug",
            "tagline",
            "bio",
            "category",
            "category_name",
            "owner_name",
            "city",
            "address",
            "is_remote_available",
            "cover_image_url",
            "logo_url",
            "verification_status",
            "subscription_tier",
            "is_featured",
            "rating_avg",
            "total_reviews",
            "weekly_availability",
            "created_at",
        ]


class VendorPrivateSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True, default="")
    owner_email = serializers.EmailField(source="user.email", read_only=True)
    owner_name = serializers.CharField(source="user.full_name", read_only=True)

    class Meta:
        model = VendorProfile
        fields = [
            "id",
            "business_name",
            "slug",
            "tagline",
            "bio",
            "category",
            "category_name",
            "owner_email",
            "owner_name",
            "city",
            "address",
            "is_remote_available",
            "cover_image_url",
            "logo_url",
            "kyc_document_url",
            "payout_upi_or_bank",
            "verification_status",
            "subscription_tier",
            "is_featured",
            "commission_rate_override",
            "rating_avg",
            "total_reviews",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "slug",
            "verification_status",
            "subscription_tier",
            "is_featured",
            "commission_rate_override",
            "rating_avg",
            "total_reviews",
            "created_at",
        ]


class AdminVendorReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = VendorProfile
        fields = [
            "verification_status",
            "subscription_tier",
            "is_featured",
            "commission_rate_override",
        ]
