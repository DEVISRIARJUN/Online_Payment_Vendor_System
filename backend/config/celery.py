"""Celery application configuration and Beat periodic schedule."""
import os
from celery import Celery
from celery.schedules import crontab

env = os.environ.get("DJANGO_ENV", "dev")
os.environ.setdefault("DJANGO_SETTINGS_MODULE", f"config.settings.{env}")

app = Celery("mvbp_platform")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()

app.conf.beat_schedule = {
    "expire-unpaid-booking-holds-every-minute": {
        "task": "apps.bookings.tasks.expire_unpaid_bookings",
        "schedule": crontab(minute="*/1"),
    },
    "auto-complete-and-release-escrow-every-15-mins": {
        "task": "apps.bookings.tasks.auto_complete_past_bookings",
        "schedule": crontab(minute="*/15"),
    },
    "send-upcoming-booking-reminders-hourly": {
        "task": "apps.notifications.tasks.send_upcoming_booking_reminders",
        "schedule": crontab(minute=0),
    },
}
