from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('authentication.urls')),
    path('api/health/', include('bloodbank.health_urls')),
    path('api/', include('bloodbank.urls')),
]
