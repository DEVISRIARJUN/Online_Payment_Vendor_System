"""Root URL routing for BookifyPro API and built React SPA."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import HttpResponse
from django.urls import include, path, re_path
from django.views.static import serve
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

FRONTEND_DIST_DIR = settings.BASE_DIR.parent / "frontend" / "dist"


def spa_entrypoint(request, *_args, **_kwargs):
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.exists():
        resp = HttpResponse(index_file.read_text(encoding="utf-8"), content_type="text/html")
        resp["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        return resp
    return HttpResponse(
        "<h2>BookifyPro API is running</h2>"
        "<p>Visit <a href='/api/docs/'>/api/docs/</a> for Swagger API docs, "
        "or start the React dev server on <a href='http://localhost:5173'>http://localhost:5173</a>.</p>",
        content_type="text/html",
    )


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/v1/core/", include("apps.core.urls")),
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/vendors/", include("apps.vendors.urls")),
    path("api/v1/services/", include("apps.services.urls")),
    path("api/v1/bookings/", include("apps.bookings.urls")),
    path("api/v1/payments/", include("apps.payments.urls")),
    path("api/v1/reviews/", include("apps.reviews.urls")),
    path("api/v1/analytics/", include("apps.analytics.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

if (FRONTEND_DIST_DIR / "assets").exists():
    urlpatterns += [
        re_path(
            r"^assets/(?P<path>.*)$",
            serve,
            {"document_root": str(FRONTEND_DIST_DIR / "assets")},
        ),
    ]

urlpatterns += [
    re_path(r"^(?!api/|admin/|media/|static/|assets/).*$", spa_entrypoint, name="spa-entrypoint"),
]
