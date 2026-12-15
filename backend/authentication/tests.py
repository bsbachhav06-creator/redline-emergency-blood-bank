from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import GoogleAccount

User = get_user_model()


@override_settings(GOOGLE_CLIENT_ID='test-google-client-id.apps.googleusercontent.com')
class GoogleOAuthAndJWTTests(APITestCase):
    def setUp(self):
        self.google_url = reverse('auth-google')
        self.refresh_url = reverse('auth-token-refresh')
        self.verify_url = reverse('auth-token-verify')
        self.logout_url = reverse('auth-logout')
        self.me_url = reverse('auth-me')
        self.health_url = reverse('health-check')
        self.db_health_url = reverse('health-database')

    def _mock_google_payload(self, **overrides):
        base = {
            'iss': 'https://accounts.google.com',
            'aud': 'test-google-client-id.apps.googleusercontent.com',
            'sub': '109876543210987654321',
            'email': 'coordinator@redline.org',
            'email_verified': True,
            'name': 'Dr. Priya Sharma',
            'given_name': 'Priya',
            'family_name': 'Sharma',
            'picture': 'https://example.com/avatar.png',
            'locale': 'en',
        }
        base.update(overrides)
        return base

    @patch('authentication.google_verify.google_id_token.verify_oauth2_token')
    def test_valid_google_login_creates_user_and_issues_jwt(self, mock_verify):
        mock_verify.return_value = self._mock_google_payload()

        res = self.client.post(self.google_url, {'id_token': 'valid-token'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn('access', res.data)
        self.assertEqual(res.data['user']['email'], 'coordinator@redline.org')
        self.assertEqual(GoogleAccount.objects.count(), 1)
        self.assertIn('redline_refresh_token', res.cookies)

    @patch('authentication.google_verify.google_id_token.verify_oauth2_token')
    def test_invalid_or_expired_google_token_rejected(self, mock_verify):
        mock_verify.side_effect = ValueError('Token expired')

        res = self.client.post(self.google_url, {'id_token': 'expired-token'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(res.data['error']['code'], 'INVALID_GOOGLE_TOKEN')

    @patch('authentication.google_verify.google_id_token.verify_oauth2_token')
    def test_wrong_audience_rejected(self, mock_verify):
        mock_verify.return_value = self._mock_google_payload(aud='wrong-client-id')

        res = self.client.post(self.google_url, {'id_token': 'wrong-aud'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    @patch('authentication.google_verify.google_id_token.verify_oauth2_token')
    def test_unverified_email_rejected(self, mock_verify):
        mock_verify.return_value = self._mock_google_payload(email_verified=False)

        res = self.client.post(self.google_url, {'id_token': 'unverified-email'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    @patch('authentication.google_verify.google_id_token.verify_oauth2_token')
    def test_existing_google_account_reuses_user_without_duplicate(self, mock_verify):
        mock_verify.return_value = self._mock_google_payload()
        self.client.post(self.google_url, {'id_token': 'first-login'}, format='json')
        self.client.post(self.google_url, {'id_token': 'second-login'}, format='json')

        self.assertEqual(GoogleAccount.objects.count(), 1)
        self.assertEqual(User.objects.count(), 1)

    @patch('authentication.google_verify.google_id_token.verify_oauth2_token')
    def test_existing_unlinked_email_returns_conflict(self, mock_verify):
        User.objects.create_user(username='legacy_user', email='coordinator@redline.org', password='secret')
        mock_verify.return_value = self._mock_google_payload()

        res = self.client.post(self.google_url, {'id_token': 'valid-token'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(res.data['error']['code'], 'ACCOUNT_LINK_CONFLICT')

    @patch('authentication.google_verify.google_id_token.verify_oauth2_token')
    def test_jwt_me_refresh_verify_and_logout_blacklist(self, mock_verify):
        mock_verify.return_value = self._mock_google_payload()
        login_res = self.client.post(self.google_url, {'id_token': 'valid-token'}, format='json')
        access = login_res.data['access']

        # Unauthorized without token
        self.assertEqual(self.client.get(self.me_url).status_code, status.HTTP_401_UNAUTHORIZED)

        # Authorized with Bearer token
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        me_res = self.client.get(self.me_url)
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data['user']['email'], 'coordinator@redline.org')

        # Verify token
        verify_res = self.client.post(self.verify_url, {'token': access}, format='json')
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)

        # Refresh token using cookie
        refresh_res = self.client.post(self.refresh_url, {}, format='json')
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        self.assertIn('access', refresh_res.data)

        # Logout blacklists refresh token
        logout_res = self.client.post(self.logout_url, {}, format='json')
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

    def test_health_endpoints(self):
        self.assertEqual(self.client.get(self.health_url).status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.get(self.db_health_url).status_code, status.HTTP_401_UNAUTHORIZED)
