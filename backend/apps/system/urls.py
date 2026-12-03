from django.urls import path
from .views import (
    system_settings_view,
    reset_system_settings_view,
    audit_logs_list_view,
    cleanup_audit_logs_view,
)

urlpatterns = [
    path('settings/', system_settings_view),
    path('settings/reset/', reset_system_settings_view),
    path('logs/', audit_logs_list_view),
    path('logs/cleanup/', cleanup_audit_logs_view),
]
