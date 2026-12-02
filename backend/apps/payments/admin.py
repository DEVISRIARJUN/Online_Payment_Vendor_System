from django.contrib import admin
from .models import Payment, PayoutRequest, Refund, VendorWallet, WalletTransaction, WebhookEvent

admin.site.register(Payment)
admin.site.register(Refund)
admin.site.register(WebhookEvent)
admin.site.register(VendorWallet)
admin.site.register(WalletTransaction)
admin.site.register(PayoutRequest)
