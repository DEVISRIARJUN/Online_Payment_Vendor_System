"""Role-based DRF permission classes."""
from rest_framework.permissions import BasePermission


class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.role == "ADMIN" or request.user.is_superuser)
        )


class IsVendor(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user and request.user.is_authenticated and request.user.role == "VENDOR"
        )


class IsApprovedVendor(BasePermission):
    message = "Your vendor account must be approved by an administrator first."

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated and request.user.role == "VENDOR"):
            return False
        profile = getattr(request.user, "vendor_profile", None)
        return bool(profile and profile.verification_status == "APPROVED")


class IsCustomer(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user and request.user.is_authenticated and request.user.role == "CUSTOMER"
        )
