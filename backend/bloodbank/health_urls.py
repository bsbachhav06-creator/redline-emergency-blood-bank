from django.urls import path

from .health_views import DatabaseHealthView, HealthCheckView

urlpatterns = [
    path('', HealthCheckView.as_view(), name='health-check'),
    path('database/', DatabaseHealthView.as_view(), name='health-database'),
]
