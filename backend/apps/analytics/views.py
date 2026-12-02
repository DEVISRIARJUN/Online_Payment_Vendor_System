"""Admin and Vendor analytics views for GMV, commissions, and booking trends."""
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.db.models import Count, Sum
from django.db.models.functions import TruncDate
from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.bookings.models import Booking
from apps.core.permissions import IsAdmin, IsVendor
from apps.payments.models import Payment, PayoutRequest, VendorWallet
from apps.services.models import Service
from apps.vendors.models import VendorProfile

User = get_user_model()


class AdminOverviewStatsView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        paid_bookings = Booking.objects.filter(
            status__in=[Booking.Status.CONFIRMED, Booking.Status.COMPLETED]
        )
        booking_aggs = paid_bookings.aggregate(
            gmv=Sum("total_amount"),
            commission_revenue=Sum("platform_commission"),
            convenience_revenue=Sum("convenience_fee"),
            total_paid_bookings=Count("id"),
        )
        upgrade_revenue = (
            Payment.objects.filter(
                purpose__in=[
                    Payment.Purpose.VENDOR_PRO_UPGRADE,
                    Payment.Purpose.VENDOR_FEATURED_BOOST,
                ],
                status=Payment.Status.CAPTURED,
            ).aggregate(total=Sum("amount"))["total"]
            or Decimal("0.00")
        )

        commission_rev = booking_aggs["commission_revenue"] or Decimal("0.00")
        convenience_rev = booking_aggs["convenience_revenue"] or Decimal("0.00")
        total_platform_revenue = commission_rev + convenience_rev + upgrade_revenue

        daily_trend = list(
            paid_bookings.annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(
                gmv=Sum("total_amount"),
                platform_revenue=Sum("platform_commission") + Sum("convenience_fee"),
                bookings=Count("id"),
            )
            .order_by("day")
        )

        return Response(
            {
                "kpis": {
                    "gmv": str(booking_aggs["gmv"] or Decimal("0.00")),
                    "platform_revenue": str(total_platform_revenue),
                    "commission_revenue": str(commission_rev),
                    "convenience_revenue": str(convenience_rev),
                    "upgrade_revenue": str(upgrade_revenue),
                    "total_bookings": Booking.objects.count(),
                    "paid_bookings": booking_aggs["total_paid_bookings"] or 0,
                    "total_customers": User.objects.filter(role="CUSTOMER").count(),
                    "approved_vendors": VendorProfile.objects.filter(verification_status="APPROVED").count(),
                    "pending_vendors": VendorProfile.objects.filter(verification_status="PENDING").count(),
                    "active_services": Service.objects.filter(is_active=True).count(),
                    "pending_payouts_count": PayoutRequest.objects.filter(status="PENDING").count(),
                    "pending_payouts_amount": str(
                        PayoutRequest.objects.filter(status="PENDING").aggregate(s=Sum("amount"))["s"]
                        or Decimal("0.00")
                    ),
                },
                "daily_trend": [
                    {
                        "date": str(row["day"]),
                        "gmv": float(row["gmv"] or 0),
                        "platform_revenue": float(row["platform_revenue"] or 0),
                        "bookings": row["bookings"],
                    }
                    for row in daily_trend
                ],
            }
        )


class VendorOverviewStatsView(APIView):
    permission_classes = [IsVendor]

    def get(self, request):
        vendor = get_object_or_404(VendorProfile, user=request.user)
        wallet, _ = VendorWallet.objects.get_or_create(vendor=vendor)
        bookings = Booking.objects.filter(vendor=vendor)

        paid = bookings.filter(status__in=[Booking.Status.CONFIRMED, Booking.Status.COMPLETED])
        daily_trend = list(
            paid.annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(earnings=Sum("vendor_earning"), bookings=Count("id"))
            .order_by("day")
        )

        return Response(
            {
                "kpis": {
                    "available_balance": str(wallet.available_balance),
                    "pending_balance": str(wallet.pending_balance),
                    "total_earned": str(wallet.total_earned),
                    "total_withdrawn": str(wallet.total_withdrawn),
                    "confirmed_bookings": bookings.filter(status="CONFIRMED").count(),
                    "completed_bookings": bookings.filter(status="COMPLETED").count(),
                    "active_services": Service.objects.filter(vendor=vendor, is_active=True).count(),
                    "rating_avg": str(vendor.rating_avg),
                    "total_reviews": vendor.total_reviews,
                },
                "daily_trend": [
                    {
                        "date": str(row["day"]),
                        "earnings": float(row["earnings"] or 0),
                        "bookings": row["bookings"],
                    }
                    for row in daily_trend
                ],
            }
        )
