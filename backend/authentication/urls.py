from django.urls import path

from .views import (
    AppTokenVerifyView,
    CookieTokenRefreshView,
    GoogleLoginView,
    LogoutView,
    MeView,
)

urlpatterns = [
    path('google/', GoogleLoginView.as_view(), name='auth-google'),
    path('token/refresh/', CookieTokenRefreshView.as_view(), name='auth-token-refresh'),
    path('token/verify/', AppTokenVerifyView.as_view(), name='auth-token-verify'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
    path('me/', MeView.as_view(), name='auth-me'),
]
