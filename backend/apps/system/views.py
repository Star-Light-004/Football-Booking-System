import copy
from datetime import timedelta
from django.db.models import Q
from django.utils import timezone
from rest_framework.decorators import api_view
from rest_framework.response import Response
from utils.jwt_utils import get_authenticated_user
from .models import AuditLog, SystemSetting
from .utils import DEFAULT_SYSTEM_SETTINGS, get_merged_settings, log_activity


SETTINGS_ALLOWED_ROLES = ('admin', 'field_owner')


def _require_system_admin(request):
    caller = get_authenticated_user(request)
    if not caller:
        return None, Response(
            {"error": "Yêu cầu đăng nhập: Vui lòng cung cấp JWT Token hợp lệ."},
            status=401,
        )
    if caller.role not in SETTINGS_ALLOWED_ROLES:
        return None, Response(
            {"error": "Truy cập bị từ chối: Chỉ Quản trị viên hoặc Chủ sân mới có quyền truy cập mục Hệ thống."},
            status=403,
        )
    return caller, None


@api_view(['GET', 'PUT'])
def system_settings_view(request):
    """
    GET: Lấy cấu hình hệ thống (hỗ trợ cả public lẫn admin).
    PUT: Cập nhật cấu hình hệ thống (chỉ admin / field_owner) và ghi AuditLog.
    """
    if request.method == 'GET':
        settings_data = get_merged_settings()
        return Response({
            "success": True,
            "settings": settings_data,
        })

    caller, err_resp = _require_system_admin(request)
    if err_resp:
        return err_resp

    payload = request.data.get('settings') if isinstance(request.data.get('settings'), dict) else request.data
    if not isinstance(payload, dict):
        return Response({"error": "Dữ liệu cấu hình không hợp lệ"}, status=400)

    before_all = get_merged_settings()
    diff = {}
    actor_name = caller.full_name or caller.email or 'Admin'

    for group_key, default_group in DEFAULT_SYSTEM_SETTINGS.items():
        if group_key not in payload or not isinstance(payload[group_key], dict):
            continue

        incoming_group = payload[group_key]
        current_group = copy.deepcopy(before_all.get(group_key, default_group))
        updated_group = copy.deepcopy(current_group)

        for field_key in default_group.keys():
            if field_key in incoming_group:
                new_val = incoming_group[field_key]
                old_val = current_group.get(field_key)
                if new_val != old_val:
                    diff[f"{group_key}.{field_key}"] = {"before": old_val, "after": new_val}
                updated_group[field_key] = new_val

        SystemSetting.objects.update_or_create(
            key=group_key,
            defaults={
                'value': updated_group,
                'updated_by': actor_name,
            },
        )

    after_all = get_merged_settings()

    if diff:
        changed_keys = ', '.join(diff.keys())
        log_activity(
            request=request,
            actor=caller,
            module='settings',
            action='UPDATE',
            target_type='SystemSetting',
            target_id='system',
            target_label='Cài đặt hệ thống',
            description=f"{actor_name} đã cập nhật cài đặt hệ thống ({changed_keys})",
            changes=diff,
        )
    else:
        setattr(request, '_audit_logged', True)

    return Response({
        "success": True,
        "message": "Đã lưu cài đặt hệ thống thành công!",
        "settings": after_all,
    })


@api_view(['POST'])
def reset_system_settings_view(request):
    caller, err_resp = _require_system_admin(request)
    if err_resp:
        return err_resp

    before_all = get_merged_settings()
    SystemSetting.objects.all().delete()
    actor_name = caller.full_name or caller.email or 'Admin'

    log_activity(
        request=request,
        actor=caller,
        module='settings',
        action='RESET',
        target_type='SystemSetting',
        target_id='system',
        target_label='Cài đặt hệ thống',
        description=f"{actor_name} đã khôi phục toàn bộ cài đặt hệ thống về mặc định",
        changes={"before": before_all, "after": DEFAULT_SYSTEM_SETTINGS},
    )

    return Response({
        "success": True,
        "message": "Đã khôi phục cài đặt mặc định!",
        "settings": copy.deepcopy(DEFAULT_SYSTEM_SETTINGS),
    })


@api_view(['GET'])
def audit_logs_list_view(request):
    """Lấy danh sách nhật ký tương tác hệ thống kèm bộ lọc & thống kê nhanh."""
    caller, err_resp = _require_system_admin(request)
    if err_resp:
        return err_resp

    qs = AuditLog.objects.all()

    module = (request.GET.get('module') or '').strip()
    action = (request.GET.get('action') or '').strip()
    status_filter = (request.GET.get('status') or '').strip()
    role_filter = (request.GET.get('role') or '').strip()
    search = (request.GET.get('search') or '').strip()
    date_from = (request.GET.get('date_from') or '').strip()
    date_to = (request.GET.get('date_to') or '').strip()

    if module and module != 'all':
        qs = qs.filter(module=module)
    if action and action != 'all':
        qs = qs.filter(action=action)
    if status_filter and status_filter != 'all':
        qs = qs.filter(status=status_filter)
    if role_filter and role_filter != 'all':
        qs = qs.filter(actor_role=role_filter)
    if date_from:
        qs = qs.filter(created_at__date__gte=date_from)
    if date_to:
        qs = qs.filter(created_at__date__lte=date_to)
    if search:
        qs = qs.filter(
            Q(actor_name__icontains=search)
            | Q(description__icontains=search)
            | Q(target_label__icontains=search)
            | Q(target_id__icontains=search)
            | Q(ip_address__icontains=search)
        )

    try:
        page = max(1, int(request.GET.get('page', 1)))
    except ValueError:
        page = 1
    try:
        page_size = min(100, max(5, int(request.GET.get('page_size', 25))))
    except ValueError:
        page_size = 25

    total = qs.count()
    offset = (page - 1) * page_size
    items = qs[offset:offset + page_size]

    today = timezone.now().date()
    today_qs = AuditLog.objects.filter(created_at__date=today)
    stats = {
        "total_all": AuditLog.objects.count(),
        "today_count": today_qs.count(),
        "admin_count": today_qs.exclude(actor_role__in=['customer', 'guest', 'system']).count(),
        "booking_payment_count": today_qs.filter(module__in=['booking', 'payment']).count(),
        "failed_count": today_qs.filter(status='failed').count(),
    }

    results = [
        {
            "id": str(item.id),
            "actor_id": item.actor_id,
            "actor_name": item.actor_name,
            "actor_role": item.actor_role,
            "module": item.module,
            "action": item.action,
            "target_type": item.target_type,
            "target_id": item.target_id,
            "target_label": item.target_label,
            "description": item.description,
            "changes": item.changes,
            "ip_address": item.ip_address,
            "user_agent": item.user_agent,
            "status": item.status,
            "created_at": item.created_at.isoformat() if item.created_at else None,
        }
        for item in items
    ]

    return Response({
        "success": True,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
        "stats": stats,
        "logs": results,
    })


@api_view(['POST'])
def cleanup_audit_logs_view(request):
    """Dọn dẹp nhật ký cũ hơn N ngày (mặc định 90 ngày)."""
    caller, err_resp = _require_system_admin(request)
    if err_resp:
        return err_resp

    try:
        days = max(7, int(request.data.get('days', 90)))
    except (TypeError, ValueError):
        days = 90

    cutoff = timezone.now() - timedelta(days=days)
    deleted_count, _ = AuditLog.objects.filter(created_at__lt=cutoff).delete()
    actor_name = caller.full_name or caller.email or 'Admin'

    log_activity(
        request=request,
        actor=caller,
        module='settings',
        action='DELETE',
        target_type='AuditLog',
        target_id='cleanup',
        target_label=f'Dọn log > {days} ngày',
        description=f"{actor_name} đã dọn {deleted_count} bản ghi nhật ký cũ hơn {days} ngày",
    )

    return Response({
        "success": True,
        "deleted_count": deleted_count,
        "message": f"Đã dọn {deleted_count} bản ghi nhật ký cũ hơn {days} ngày.",
    })
