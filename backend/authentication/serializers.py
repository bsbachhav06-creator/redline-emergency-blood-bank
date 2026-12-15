from django.contrib.auth import get_user_model
from rest_framework import serializers

User = get_user_model()


class GoogleLoginSerializer(serializers.Serializer):
    id_token = serializers.CharField(required=True, allow_blank=False, trim_whitespace=True)


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField(required=False, allow_blank=True)


class AuthUserSerializer(serializers.ModelSerializer):
    id = serializers.SerializerMethodField()
    name = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()
    facility = serializers.SerializerMethodField()
    picture = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'name', 'email', 'role', 'facility', 'picture')

    def get_id(self, obj) -> str:
        return str(obj.pk)

    def get_name(self, obj) -> str:
        full = obj.get_full_name().strip()
        if full:
            return full
        google_account = getattr(obj, 'google_account', None)
        if google_account and google_account.full_name:
            return google_account.full_name
        return obj.username

    def get_role(self, obj) -> str:
        google_account = getattr(obj, 'google_account', None)
        if google_account and google_account.role:
            return google_account.role
        return 'Administrator' if obj.is_staff else 'Coordinator'

    def get_facility(self, obj) -> str:
        google_account = getattr(obj, 'google_account', None)
        return google_account.facility if google_account else ''

    def get_picture(self, obj) -> str:
        google_account = getattr(obj, 'google_account', None)
        return google_account.picture_url if google_account else ''
