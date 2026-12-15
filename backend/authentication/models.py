from django.conf import settings
from django.db import models


class GoogleAccount(models.Model):
    """Maps a verified Google 'sub' identifier to a Django User."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='google_account',
    )
    google_sub = models.CharField(max_length=255, unique=True, db_index=True)
    email = models.EmailField(db_index=True)
    email_verified = models.BooleanField(default=False)
    full_name = models.CharField(max_length=255, blank=True)
    given_name = models.CharField(max_length=150, blank=True)
    family_name = models.CharField(max_length=150, blank=True)
    picture_url = models.URLField(max_length=500, blank=True)
    locale = models.CharField(max_length=32, blank=True)
    role = models.CharField(max_length=50, default='Coordinator')
    facility = models.CharField(max_length=150, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'auth_google_account'
        verbose_name = 'Google Account'
        verbose_name_plural = 'Google Accounts'

    def __str__(self) -> str:
        return f'{self.email} ({self.google_sub})'
