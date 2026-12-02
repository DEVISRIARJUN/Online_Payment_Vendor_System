from django.urls import path
from .views import HealthCheckView, PlatformSettingView

urlpatterns = [
    path("health/", HealthCheckView.as_view(), name="health-check"),
    path("settings/", PlatformSettingView.as_view(), name="platform-settings"),
]
