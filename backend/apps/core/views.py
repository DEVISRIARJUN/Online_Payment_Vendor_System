"""Core healthcheck and monetization configuration endpoints."""
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import PlatformSetting
from .permissions import IsAdmin
from .serializers import PlatformSettingSerializer


class HealthCheckView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({"status": "ok", "service": "BookifyPro API"}, status=status.HTTP_200_OK)


class PlatformSettingView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [IsAdmin()]

    def get(self, request):
        setting = PlatformSetting.get_solo()
        return Response(PlatformSettingSerializer(setting).data)

    def patch(self, request):
        setting = PlatformSetting.get_solo()
        serializer = PlatformSettingSerializer(setting, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
