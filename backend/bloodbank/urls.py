from django.db import ProgrammingError
from django.urls import include, path
from rest_framework import serializers, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter

from .models import (
    Appointment,
    BloodBank,
    BloodDonation,
    BloodRequest,
    BloodStock,
    BloodTest,
    BloodTransaction,
    Doctor,
    Donor,
    Hospital,
    Recipient,
    Staff,
)


def _make_viewset(model_cls, order_field: str):
    serializer_cls = type(
        f'{model_cls.__name__}Serializer',
        (serializers.ModelSerializer,),
        {'Meta': type('Meta', (), {'model': model_cls, 'fields': '__all__'})},
    )
    def _list(self, request, *args, **kwargs):
        try:
            return super(self.__class__, self).list(request, *args, **kwargs)
        except ProgrammingError:
            return Response([])

    return type(
        f'{model_cls.__name__}ViewSet',
        (viewsets.ModelViewSet,),
        {
            'queryset': model_cls.objects.all().order_by(order_field),
            'serializer_class': serializer_cls,
            'permission_classes': (IsAuthenticated,),
            'list': _list,
        },
    )


router_slash = DefaultRouter(trailing_slash=True)
router_no_slash = DefaultRouter(trailing_slash=False)

for r in (router_slash, router_no_slash):
    r.register(r'donors', _make_viewset(Donor, 'donor_id'), basename='donor')
    r.register(r'hospitals', _make_viewset(Hospital, 'hospital_id'), basename='hospital')
    r.register(r'recipients', _make_viewset(Recipient, 'recipient_id'), basename='recipient')
    r.register(r'blood-banks', _make_viewset(BloodBank, 'bank_id'), basename='blood-bank')
    r.register(r'blood-stock', _make_viewset(BloodStock, 'stock_id'), basename='blood-stock')
    r.register(r'donations', _make_viewset(BloodDonation, 'donation_id'), basename='donation')
    r.register(r'blood-requests', _make_viewset(BloodRequest, 'request_id'), basename='blood-request')
    r.register(r'transactions', _make_viewset(BloodTransaction, 'transaction_id'), basename='transaction')
    r.register(r'doctors', _make_viewset(Doctor, 'doctor_id'), basename='doctor')
    r.register(r'staff', _make_viewset(Staff, 'staff_id'), basename='staff')
    r.register(r'blood-tests', _make_viewset(BloodTest, 'test_id'), basename='blood-test')
    r.register(r'appointments', _make_viewset(Appointment, 'appointment_id'), basename='appointment')

urlpatterns = [
    path('', include(router_slash.urls)),
    path('', include(router_no_slash.urls)),
]
