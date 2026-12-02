from django.urls import path
from .views import (
    AdminPayoutListView,
    AdminPayoutProcessView,
    AdminWebhookLogListView,
    CreateRazorpayOrderView,
    RazorpayWebhookView,
    VendorPayoutListCreateView,
    VendorUpgradeOrderView,
    VendorWalletView,
    VerifyPaymentView,
)

urlpatterns = [
    path("create-order/", CreateRazorpayOrderView.as_view(), name="payment-create-order"),
    path("vendor-upgrade/", VendorUpgradeOrderView.as_view(), name="payment-vendor-upgrade"),
    path("verify/", VerifyPaymentView.as_view(), name="payment-verify"),
    path("webhook/", RazorpayWebhookView.as_view(), name="razorpay-webhook"),
    path("wallet/", VendorWalletView.as_view(), name="vendor-wallet"),
    path("payouts/", VendorPayoutListCreateView.as_view(), name="vendor-payouts"),
    path("admin/payouts/", AdminPayoutListView.as_view(), name="admin-payouts"),
    path("admin/payouts/<uuid:pk>/", AdminPayoutProcessView.as_view(), name="admin-payout-process"),
    path("admin/webhooks/", AdminWebhookLogListView.as_view(), name="admin-webhooks"),
]
