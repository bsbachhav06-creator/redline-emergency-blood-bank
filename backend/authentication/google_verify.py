from dataclasses import dataclass
from django.conf import settings
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token


class GoogleTokenVerificationError(Exception):
    """Raised when a Google ID token fails signature, issuer, audience, or email checks."""


@dataclass(frozen=True)
class VerifiedGooglePayload:
    sub: str
    email: str
    email_verified: bool
    name: str
    given_name: str
    family_name: str
    picture: str
    locale: str


VALID_ISSUERS = {'accounts.google.com', 'https://accounts.google.com'}


def verify_google_id_token(raw_id_token: str) -> VerifiedGooglePayload:
    """
    Verify a Google Identity Services ID token server-side using google-auth.
    Validates signature, issuer, audience (GOOGLE_CLIENT_ID), expiration, and email_verified.
    """
    client_id = getattr(settings, 'GOOGLE_CLIENT_ID', '').strip()
    if not client_id or client_id == 'CHANGE_ME':
        raise GoogleTokenVerificationError('Google OAuth client ID is not configured on the server.')

    if not raw_id_token or not isinstance(raw_id_token, str):
        raise GoogleTokenVerificationError('Missing Google ID token.')

    try:
        idinfo = google_id_token.verify_oauth2_token(
            raw_id_token,
            google_requests.Request(),
            client_id,
        )
    except Exception as exc:
        raise GoogleTokenVerificationError(f'Invalid or expired Google ID token: {exc}') from exc

    issuer = idinfo.get('iss')
    if issuer not in VALID_ISSUERS:
        raise GoogleTokenVerificationError('Invalid token issuer.')

    if idinfo.get('aud') != client_id:
        raise GoogleTokenVerificationError('Token audience mismatch.')

    if not idinfo.get('email_verified', False):
        raise GoogleTokenVerificationError('Google account email is not verified.')

    sub = idinfo.get('sub')
    email = idinfo.get('email')
    if not sub or not email:
        raise GoogleTokenVerificationError('Google token missing required subject or email.')

    return VerifiedGooglePayload(
        sub=str(sub),
        email=str(email).strip().lower(),
        email_verified=bool(idinfo.get('email_verified', False)),
        name=str(idinfo.get('name', '')).strip(),
        given_name=str(idinfo.get('given_name', '')).strip(),
        family_name=str(idinfo.get('family_name', '')).strip(),
        picture=str(idinfo.get('picture', '')).strip(),
        locale=str(idinfo.get('locale', '')).strip(),
    )
