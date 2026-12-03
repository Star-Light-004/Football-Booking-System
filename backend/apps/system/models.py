import uuid
from django.db import models


class SystemSetting(models.Model):
    key = models.CharField(max_length=100, unique=True, verbose_name='Nhóm cấu hình')
    value = models.JSONField(default=dict, verbose_name='Giá trị cấu hình')
    updated_by = models.CharField(max_length=150, blank=True, default='', verbose_name='Người cập nhật')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Cập nhật lúc')

    class Meta:
        managed = True
        db_table = 'system_settings'
        verbose_name = 'Cài đặt hệ thống'
        verbose_name_plural = 'Cài đặt hệ thống'

    def __str__(self):
        return f"{self.key} (cập nhật: {self.updated_at})"


class AuditLog(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    actor_id = models.CharField(max_length=64, blank=True, default='', db_index=True)
    actor_name = models.CharField(max_length=150, blank=True, default='Hệ thống')
    actor_role = models.CharField(max_length=40, blank=True, default='system')
    module = models.CharField(max_length=40, db_index=True)
    action = models.CharField(max_length=30, db_index=True)
    target_type = models.CharField(max_length=60, blank=True, default='')
    target_id = models.CharField(max_length=80, blank=True, default='')
    target_label = models.CharField(max_length=200, blank=True, default='')
    description = models.TextField()
    changes = models.JSONField(null=True, blank=True)
    ip_address = models.CharField(max_length=64, blank=True, default='')
    user_agent = models.CharField(max_length=255, blank=True, default='')
    status = models.CharField(max_length=20, default='success', db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        managed = True
        db_table = 'system_audit_logs'
        ordering = ['-created_at']
        verbose_name = 'Nhật ký hệ thống'
        verbose_name_plural = 'Nhật ký hệ thống'

    def __str__(self):
        return f"[{self.module}/{self.action}] {self.actor_name}: {self.description[:60]}"
