from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenVerifyView

from .google_verify import GoogleTokenVerificationError, verify_google_id_token
from .models import GoogleAccount
from .serializers import AuthUserSerializer, GoogleLoginSerializer, LogoutSerializer

User = get_user_model()


def _set_refresh_cookie(response: Response, refresh_token: str) -> None:
    max_age = int(settings.SIMPLE_JWT['REFRESH_TOKEN_LIFETIME'].total_seconds())
    response.set_cookie(
        key=settings.AUTH_REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=max_age,
        httponly=settings.AUTH_COOKIE_HTTPONLY,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite=settings.AUTH_COOKIE_SAMESITE,
        path=settings.AUTH_COOKIE_PATH,
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=settings.AUTH_REFRESH_COOKIE_NAME,
        path=settings.AUTH_COOKIE_PATH,
        samesite=settings.AUTH_COOKIE_SAMESITE,
    )


class GoogleLoginView(APIView):
    """POST /api/auth/google/ — Verify Google ID token and issue application JWTs."""

    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = 'auth'

    def post(self, request):
        serializer = GoogleLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            payload = verify_google_id_token(serializer.validated_data['id_token'])
        except GoogleTokenVerificationError as exc:
            return Response(
                {'error': {'code': 'INVALID_GOOGLE_TOKEN', 'message': str(exc)}},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        google_account = GoogleAccount.objects.select_related('user').filter(google_sub=payload.sub).first()

        if google_account:
            user = google_account.user
            if not user.is_active:
                return Response(
                    {'error': {'code': 'ACCOUNT_DISABLED', 'message': 'This user account is disabled.'}},
                    status=status.HTTP_403_FORBIDDEN,
                )
            google_account.email = payload.email
            google_account.email_verified = payload.email_verified
            google_account.full_name = payload.name
            google_account.given_name = payload.given_name
            google_account.family_name = payload.family_name
            google_account.picture_url = payload.picture
            google_account.locale = payload.locale
            google_account.save(update_fields=[
                'email', 'email_verified', 'full_name', 'given_name',
                'family_name', 'picture_url', 'locale', 'updated_at',
            ])
        else:
            # Prevent silent account takeover of an existing unlinked email account
            existing_user = User.objects.filter(email__iexact=payload.email).first()
            if existing_user is not None:
                return Response(
                    {
                        'error': {
                            'code': 'ACCOUNT_LINK_CONFLICT',
                            'message': (
                                'An account with this email already exists without a linked Google '
                                'identity. Sign in with your existing credentials first.'
                            ),
                        }
                    },
                    status=status.HTTP_409_CONFLICT,
                )

            with transaction.atomic():
                username = f'google_{payload.sub}'
                user = User.objects.create_user(
                    username=username,
                    email=payload.email,
                    first_name=payload.given_name[:150],
                    last_name=payload.family_name[:150],
                    password=None,
                )
                user.set_unusable_password()
                user.save(update_fields=['password'])

                GoogleAccount.objects.create(
                    user=user,
                    google_sub=payload.sub,
                    email=payload.email,
                    email_verified=payload.email_verified,
                    full_name=payload.name,
                    given_name=payload.given_name,
                    family_name=payload.family_name,
                    picture_url=payload.picture,
                    locale=payload.locale,
                )

        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)
        expires_in = int(settings.SIMPLE_JWT['ACCESS_TOKEN_LIFETIME'].total_seconds())

        response = Response(
            {
                'token': access_token,
                'access': access_token,
                'expiresInSeconds': expires_in,
                'user': AuthUserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )
        _set_refresh_cookie(response, str(refresh))
        return response


class CookieTokenRefreshView(APIView):
    """POST /api/auth/token/refresh/ — Rotate refresh token from HttpOnly cookie or body."""

    permission_classes = (AllowAny,)
    throttle_classes = (ScopedRateThrottle,)
    throttle_scope = 'auth'

    def post(self, request):
        raw_refresh = request.COOKIES.get(settings.AUTH_REFRESH_COOKIE_NAME) or request.data.get('refresh')
        if not raw_refresh:
            return Response(
                {'error': {'code': 'MISSING_REFRESH_TOKEN', 'message': 'Refresh token is required.'}},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        serializer = TokenRefreshSerializer(data={'refresh': raw_refresh})
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError as exc:
            response = Response(
                {'error': {'code': 'INVALID_REFRESH_TOKEN', 'message': str(exc)}},
                status=status.HTTP_401_UNAUTHORIZED,
            )
            _clear_refresh_cookie(response)
            return response

        data = serializer.validated_data
        expires_in = int(settings.SIMPLE_JWT['ACCESS_TOKEN_LIFETIME'].total_seconds())
        response = Response(
            {
                'token': data['access'],
                'access': data['access'],
                'expiresInSeconds': expires_in,
            },
            status=status.HTTP_200_OK,
        )
        if 'refresh' in data:
            _set_refresh_cookie(response, data['refresh'])
        return response


class LogoutView(APIView):
    """POST /api/auth/logout/ — Blacklist refresh token and clear cookie."""

    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        raw_refresh = (
            request.COOKIES.get(settings.AUTH_REFRESH_COOKIE_NAME)
            or serializer.validated_data.get('refresh')
        )
        if raw_refresh:
            try:
                token = RefreshToken(raw_refresh)
                token.blacklist()
            except (TokenError, InvalidToken):
                pass

        response = Response({'detail': 'Successfully logged out.'}, status=status.HTTP_200_OK)
        _clear_refresh_cookie(response)
        return response


class MeView(APIView):
    """GET /api/auth/me/ — Return the authenticated user's profile."""

    permission_classes = (IsAuthenticated,)

    def get(self, request):
        return Response({'user': AuthUserSerializer(request.user).data}, status=status.HTTP_200_OK)


class AppTokenVerifyView(TokenVerifyView):
    """POST /api/auth/token/verify/ — Verify an application JWT."""

    permission_classes = (AllowAny,)
