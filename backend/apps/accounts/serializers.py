"""Serializers for authentication, registration, and user profile."""
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils.text import slugify
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    vendor_profile = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "full_name",
            "phone",
            "role",
            "avatar_url",
            "is_verified",
            "is_active",
            "created_at",
            "vendor_profile",
        ]
        read_only_fields = ["id", "email", "role", "is_verified", "is_active", "created_at"]

    def get_vendor_profile(self, obj):
        profile = getattr(obj, "vendor_profile", None)
        if not profile:
            return None
        return {
            "id": str(profile.id),
            "business_name": profile.business_name,
            "slug": profile.slug,
            "verification_status": profile.verification_status,
            "subscription_tier": profile.subscription_tier,
            "is_featured": profile.is_featured,
        }


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    role = serializers.ChoiceField(choices=["CUSTOMER", "VENDOR"], default="CUSTOMER")
    business_name = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ["email", "full_name", "phone", "password", "role", "business_name"]

    def validate(self, attrs):
        if attrs.get("role") == "VENDOR" and not attrs.get("business_name", "").strip():
            raise serializers.ValidationError({"business_name": "Business name is required for vendor registration."})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        from apps.vendors.models import VendorProfile
        from apps.payments.models import VendorWallet

        business_name = validated_data.pop("business_name", "").strip()
        password = validated_data.pop("password")
        user = User.objects.create_user(password=password, **validated_data)

        if user.role == User.Role.VENDOR:
            base_slug = slugify(business_name) or "vendor"
            slug = base_slug
            counter = 1
            while VendorProfile.objects.filter(slug=slug).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1
            profile = VendorProfile.objects.create(
                user=user,
                business_name=business_name,
                slug=slug,
                verification_status=VendorProfile.VerificationStatus.PENDING,
            )
            VendorWallet.objects.create(vendor=profile)

        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        token["full_name"] = user.full_name
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data
