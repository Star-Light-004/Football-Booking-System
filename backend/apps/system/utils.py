import copy
import os
from .models import AuditLog, SystemSetting


DEFAULT_SYSTEM_SETTINGS = {
    'general': {
        'site_name': 'Sân Bóng Hải Châu',
        'hotline': '1900 88 99 22',
        'email': 'contact@sanbonghaichau.vn',
        'address': 'Hải Châu, Đà Nẵng',
        'open_time': '05:00',
        'close_time': '23:00',
        'announcement': '',
    },
    'booking': {
        'qr_hold_minutes': 10,
        'deposit_percent': 50,
        'cancel_before_hours': 2,
        'allow_customer_cancel': True,
        'auto_cleaning_after_match': True,
    },
    'payment': {
        'bank_code': os.environ.get('BANK_CODE', 'MB'),
        'bank_account_no': os.environ.get('BANK_ACCOUNT_NO', ''),
        'bank_account_name': os.environ.get('BANK_ACCOUNT_NAME', ''),
        'transfer_prefix': 'SBHC',
        'enable_qr_payment': True,
        'enable_cash_payment': True,
    },
    'security': {
        'maintenance_mode': False,
        'maintenance_message': 'Hệ thống đang bảo trì định kỳ. Vui lòng quay lại sau ít phút.',
        'otp_expire_minutes': 10,
        'otp_cooldown_seconds': 45,
        'log_retention_days': 90,
    },
}


def get_merged_settings():
    """Trả về toàn bộ cấu hình hệ thống (gộp mặc định + giá trị đã lưu trong DB)."""
    merged = copy.deepcopy(DEFAULT_SYSTEM_SETTINGS)
    try:
        for row in SystemSetting.objects.all():
            if row.key in merged and isinstance(row.value, dict):
                merged[row.key].update(row.value)
            elif isinstance(row.value, dict):
                merged[row.key] = row.value
    except Exception:
        pass
    return merged


def get_client_ip(request):
    if not request:
        return ''
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        return x_forwarded_for.split(',')[0].strip()[:64]
    return (request.META.get('REMOTE_ADDR') or '')[:64]


def log_activity(
    request=None,
    module='system',
    action='UPDATE',
    target_type='',
    target_id='',
    target_label='',
    description='',
    changes=None,
    status='success',
    actor=None,
):
    """
    Ghi nhận nhật ký tương tác vào bảng system_audit_logs.
    Được bọc try/except để tuyệt đối không làm gián đoạn luồng nghiệp vụ chính.
    """
    if request is not None:
        try:
            setattr(request, '_audit_logged', True)
        except Exception:
            pass
    try:
        resolved_actor = actor
        if resolved_actor is None and request is not None:
            try:
                from utils.jwt_utils import get_authenticated_user
                resolved_actor = get_authenticated_user(request)
            except Exception:
                resolved_actor = None

        actor_id = ''
        actor_name = 'Khách / Hệ thống'
        actor_role = 'guest'

        if resolved_actor is not None:
            actor_id = str(getattr(resolved_actor, 'id', '') or '')
            actor_name = (
                getattr(resolved_actor, 'full_name', None)
                or getattr(resolved_actor, 'email', None)
                or getattr(resolved_actor, 'phone', None)
                or 'Người dùng'
            )
            actor_role = getattr(resolved_actor, 'role', 'customer') or 'customer'

        user_agent = ''
        if request is not None:
            user_agent = (request.META.get('HTTP_USER_AGENT') or '')[:255]

        AuditLog.objects.create(
            actor_id=actor_id,
            actor_name=str(actor_name)[:150],
            actor_role=str(actor_role)[:40],
            module=str(module)[:40],
            action=str(action)[:30],
            target_type=str(target_type)[:60],
            target_id=str(target_id)[:80],
            target_label=str(target_label)[:200],
            description=str(description or f"{actor_name} thực hiện {action} trên {module}"),
            changes=changes,
            ip_address=get_client_ip(request),
            user_agent=user_agent,
            status='failed' if status == 'failed' else 'success',
        )
    except Exception as log_err:
        print("AuditLog warning:", log_err)
