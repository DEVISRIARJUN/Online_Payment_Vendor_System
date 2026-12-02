"""End-to-end API tests for RBAC, slot locking, Razorpay HMAC & webhooks, and payouts."""
from datetime import date, time, timedelta
from decimal import Decimal
import hashlib
import hmac
import json

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.utils import timezone
import pytest
from rest_framework.test import APIClient

from apps.bookings.models import Booking
from apps.core.models import PlatformSetting
from apps.payments.models import Payment, VendorWallet, WebhookEvent
from apps.services.models import Service
from apps.vendors.models import Category, VendorAvailability, VendorProfile

User = get_user_model()


@pytest.fixture
def setup_marketplace(db):
    PlatformSetting.get_solo()
    cat = Category.objects.create(name="Tech", slug="tech")

    admin = User.objects.create_superuser("admin@test.com", "AdminPass123", full_name="Admin")
    customer = User.objects.create_user("cust@test.com", "CustPass123", full_name="Cust", role="CUSTOMER")
    vendor_user = User.objects.create_user("vend@test.com", "VendPass123", full_name="Vend", role="VENDOR")

    vendor = VendorProfile.objects.create(
        user=vendor_user,
        business_name="Test Studio",
        slug="test-studio",
        category=cat,
        verification_status=VendorProfile.VerificationStatus.APPROVED,
        payout_upi_or_bank="test@upi",
    )
    VendorWallet.objects.create(vendor=vendor)

    target_date = timezone.localdate() + timedelta(days=3)
    VendorAvailability.objects.create(
        vendor=vendor,
        day_of_week=target_date.weekday(),
        start_time=time(9, 0),
        end_time=time(13, 0),
        is_available=True,
    )
    service = Service.objects.create(
        vendor=vendor,
        category=cat,
        title="Architecture Consultation",
        description="Deep review",
        price=Decimal("1000.00"),
        duration_minutes=60,
        buffer_minutes=0,
    )
    return {
        "admin": admin,
        "customer": customer,
        "vendor_user": vendor_user,
        "vendor": vendor,
        "service": service,
        "target_date": target_date,
    }


@pytest.mark.django_db
def test_rbac_blocks_customer_from_admin_and_vendor_routes(setup_marketplace):
    client = APIClient()
    client.force_authenticate(user=setup_marketplace["customer"])

    assert client.get("/api/v1/analytics/admin/").status_code == 403
    assert client.get("/api/v1/vendors/me/profile/").status_code == 403
    assert client.get("/api/v1/services/").status_code == 200


@pytest.mark.django_db
def test_booking_slot_locking_prevents_double_booking(setup_marketplace):
    client = APIClient()
    client.force_authenticate(user=setup_marketplace["customer"])
    service = setup_marketplace["service"]
    target_date = setup_marketplace["target_date"].strftime("%Y-%m-%d")

    slots_resp = client.get(f"/api/v1/bookings/available-slots/?service_id={service.id}&date={target_date}")
    assert slots_resp.status_code == 200
    assert len(slots_resp.data["slots"]) == 4

    payload = {
        "service_id": str(service.id),
        "booking_date": target_date,
        "start_time": "10:00",
    }
    first = client.post("/api/v1/bookings/", payload, format="json")
    assert first.status_code == 201
    assert Decimal(first.data["platform_commission"]) == Decimal("100.00")
    assert Decimal(first.data["convenience_fee"]) == Decimal("20.00")
    assert Decimal(first.data["total_amount"]) == Decimal("1020.00")

    # Second booking for the exact same slot must fail with 409 Conflict
    second = client.post("/api/v1/bookings/", payload, format="json")
    assert second.status_code == 409


@pytest.mark.django_db
@override_settings(RAZORPAY_WEBHOOK_SECRET="test_wh_secret")
def test_razorpay_webhook_verification_idempotency_and_escrow_release(setup_marketplace):
    cust_client = APIClient()
    cust_client.force_authenticate(user=setup_marketplace["customer"])
    target_date = setup_marketplace["target_date"].strftime("%Y-%m-%d")

    b_resp = cust_client.post(
        "/api/v1/bookings/",
        {
            "service_id": str(setup_marketplace["service"].id),
            "booking_date": target_date,
            "start_time": "11:00",
        },
        format="json",
    )
    booking_id = b_resp.data["id"]

    order_resp = cust_client.post("/api/v1/payments/create-order/", {"booking_id": booking_id}, format="json")
    assert order_resp.status_code == 201
    order_id = order_resp.data["order_id"]

    webhook_payload = json.dumps({
        "event": "payment.captured",
        "payload": {
            "payment": {
                "entity": {
                    "id": "pay_rzp_12345",
                    "order_id": order_id,
                    "method": "upi",
                }
            }
        },
    }).encode("utf-8")

    # Reject invalid HMAC signature
    bad_resp = APIClient().post(
        "/api/v1/payments/webhook/",
        data=webhook_payload,
        content_type="application/json",
        HTTP_X_RAZORPAY_SIGNATURE="invalid_sig",
        HTTP_X_RAZORPAY_EVENT_ID="evt_001",
    )
    assert bad_resp.status_code == 400

    # Valid HMAC signature confirms booking and credits escrow
    valid_sig = hmac.new(b"test_wh_secret", webhook_payload, hashlib.sha256).hexdigest()
    good_resp = APIClient().post(
        "/api/v1/payments/webhook/",
        data=webhook_payload,
        content_type="application/json",
        HTTP_X_RAZORPAY_SIGNATURE=valid_sig,
        HTTP_X_RAZORPAY_EVENT_ID="evt_001",
    )
    assert good_resp.status_code == 200
    assert good_resp.data["status"] == "processed"

    booking = Booking.objects.get(pk=booking_id)
    assert booking.status == Booking.Status.CONFIRMED

    # Duplicate webhook event must be idempotent (not double-credit wallet)
    dup_resp = APIClient().post(
        "/api/v1/payments/webhook/",
        data=webhook_payload,
        content_type="application/json",
        HTTP_X_RAZORPAY_SIGNATURE=valid_sig,
        HTTP_X_RAZORPAY_EVENT_ID="evt_001",
    )
    assert dup_resp.status_code == 200
    assert dup_resp.data["status"] == "already_processed"

    wallet = VendorWallet.objects.get(vendor=setup_marketplace["vendor"])
    assert wallet.pending_balance == Decimal("900.00")
    assert wallet.available_balance == Decimal("0.00")

    # Vendor marks booking complete -> releases escrow to available_balance
    vend_client = APIClient()
    vend_client.force_authenticate(user=setup_marketplace["vendor_user"])
    comp_resp = vend_client.post(f"/api/v1/bookings/{booking_id}/complete/")
    assert comp_resp.status_code == 200

    wallet.refresh_from_db()
    assert wallet.pending_balance == Decimal("0.00")
    assert wallet.available_balance == Decimal("900.00")


@pytest.mark.django_db
def test_booking_cancellation_refund_adjusts_escrow(setup_marketplace):
    cust_client = APIClient()
    cust_client.force_authenticate(user=setup_marketplace["customer"])
    target_date = setup_marketplace["target_date"].strftime("%Y-%m-%d")

    b_resp = cust_client.post(
        "/api/v1/bookings/",
        {
            "service_id": str(setup_marketplace["service"].id),
            "booking_date": target_date,
            "start_time": "09:00",
        },
        format="json",
    )
    booking_id = b_resp.data["id"]
    order_resp = cust_client.post("/api/v1/payments/create-order/", {"booking_id": booking_id}, format="json")
    cust_client.post(
        "/api/v1/payments/verify/",
        {"razorpay_order_id": order_resp.data["order_id"], "simulate_success": True},
        format="json",
    )

    cancel_resp = cust_client.post(
        f"/api/v1/bookings/{booking_id}/cancel/",
        {"reason": "Schedule changed"},
        format="json",
    )
    assert cancel_resp.status_code == 200
    assert Decimal(cancel_resp.data["refund"]["refund_amount"]) == Decimal("1020.00")
    wallet = VendorWallet.objects.get(vendor=setup_marketplace["vendor"])
    assert wallet.pending_balance == Decimal("0.00")


@pytest.mark.django_db
def test_root_url_serves_frontend_or_landing():
    client = APIClient()
    resp = client.get("/")
    assert resp.status_code == 200
    assert "BookifyPro" in resp.content.decode("utf-8")
