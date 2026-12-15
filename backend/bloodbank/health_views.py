from django.db import DatabaseError, connections
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthCheckView(APIView):
    """GET /api/health/ — Public application liveness probe."""

    permission_classes = (AllowAny,)

    def get(self, request):
        return Response(
            {
                'status': 'ok',
                'service': 'redline-emergency-blood-bank',
                'timestamp': timezone.now().isoformat(),
            },
            status=status.HTTP_200_OK,
        )


class DatabaseHealthView(APIView):
    """GET /api/health/database/ — Protected MySQL connectivity check."""

    permission_classes = (IsAuthenticated,)

    def get(self, request):
        try:
            conn = connections['default']
            with conn.cursor() as cursor:
                cursor.execute('SELECT 1')
                cursor.fetchone()
            return Response(
                {
                    'status': 'ok',
                    'database': 'connected',
                    'engine': conn.vendor,
                    'timestamp': timezone.now().isoformat(),
                },
                status=status.HTTP_200_OK,
            )
        except DatabaseError:
            return Response(
                {
                    'error': {
                        'code': 'DATABASE_UNAVAILABLE',
                        'message': 'Database connection check failed.',
                    }
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
