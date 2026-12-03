import json
from .utils import log_activity


MUTATING_METHODS = {'POST', 'PUT', 'PATCH', 'DELETE'}
SENSITIVE_KEYS = {'password', 'password_hash', 'old_password', 'new_password', 'confirm_password', 'token', 'access_token', 'otp_code'}


def _sanitize_dict(data):
    if not isinstance(data, dict):
        return None
    cleaned = {}
    for k, v in data.items():
        if str(k).lower() in SENSITIVE_KEYS:
            continue
        if isinstance(v, (str, int, float, bool)) or v is None:
            s = str(v) if v is not None else ''
            cleaned[k] = s[:200] if isinstance(v, str) else v
        elif isinstance(v, list):
            cleaned[k] = f"[{len(v)} mục]" if len(v) > 8 else v
        elif isinstance(v, dict):
            cleaned[k] = _sanitize_dict(v)
    return cleaned or None


def _extract_request_payload(request):
    try:
        content_type = (request.META.get('CONTENT_TYPE') or '').lower()
        if 'application/json' in content_type and request.body:
            parsed = json.loads(request.body.decode('utf-8'))
            if isinstance(parsed, dict):
                return parsed
    except Exception:
        pass
    try:
        if request.POST:
            return request.POST.dict()
    except Exception:
        pass
    return {}


def _extract_label(payload, resp_data):
    for src in (resp_data, payload):
        if not isinstance(src, dict):
            continue
        for key in (
            'field_name', 'name', 'title', 'full_name', 'fullname',
            'code', 'voucher_code', 'booking_code', 'email', 'phone',
            'category', 'service_name',
        ):
            val = src.get(key)
            if val:
                return str(val)[:150]
        if isinstance(src.get('data'), dict):
            nested = _extract_label(src['data'], None)
            if nested:
                return nested
    return ''


def _resolve_human_summary(path, method, payload, resp_data, actor_name):
    clean = path.lower()
    label = _extract_label(payload, resp_data)
    suffix = f": {label}" if label else ""

    if '/api/bookings/' in clean:
        module = 'booking'
        if 'cancel' in clean:
            action, desc = 'CANCEL', f"{actor_name} đã hủy đơn đặt sân{suffix}"
        elif 'confirm' in clean or 'approve' in clean:
            action, desc = 'APPROVE', f"{actor_name} đã xác nhận đơn đặt sân{suffix}"
        elif 'tournament' in clean:
            action = 'CREATE' if method == 'POST' else 'UPDATE'
            desc = f"{actor_name} đã {'gửi/tạo' if method == 'POST' else 'cập nhật'} yêu cầu giải đấu{suffix}"
        elif method == 'POST':
            action, desc = 'CREATE', f"{actor_name} đã tạo đơn đặt sân mới{suffix}"
        elif method == 'DELETE':
            action, desc = 'DELETE', f"{actor_name} đã xóa đơn đặt sân{suffix}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật đơn đặt sân{suffix}"

    elif '/api/payments/' in clean:
        module = 'payment'
        if 'webhook' in clean or 'sepay' in clean:
            action, desc = 'APPROVE', f"Hệ thống nhận thanh toán chuyển khoản QR{suffix}"
        elif method == 'POST':
            action, desc = 'CREATE', f"{actor_name} đã thực hiện giao dịch thanh toán{suffix}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật trạng thái thanh toán{suffix}"

    elif '/api/football-fields/' in clean or '/api/fields/' in clean:
        module = 'field'
        if method == 'POST':
            action, desc = 'CREATE', f"{actor_name} đã thêm sân bóng mới{suffix}"
        elif method == 'DELETE':
            action, desc = 'DELETE', f"{actor_name} đã xóa sân bóng{suffix}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật thông tin sân bóng{suffix}"

    elif '/api/services/' in clean:
        module = 'service'
        if method == 'POST':
            action, desc = 'CREATE', f"{actor_name} đã thêm dịch vụ mới{suffix}"
        elif method == 'DELETE':
            action, desc = 'DELETE', f"{actor_name} đã xóa dịch vụ{suffix}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật dịch vụ{suffix}"

    elif '/api/timeslots/' in clean:
        module = 'timeslot'
        if method == 'POST':
            action, desc = 'CREATE', f"{actor_name} đã thêm khung giờ / bảng giá mới{suffix}"
        elif method == 'DELETE':
            action, desc = 'DELETE', f"{actor_name} đã xóa khung giờ{suffix}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật khung giờ / giá thuê sân{suffix}"

    elif '/api/vouchers/' in clean:
        module = 'voucher'
        if method == 'POST':
            action, desc = 'CREATE', f"{actor_name} đã tạo / phát voucher mới{suffix}"
        elif method == 'DELETE':
            action, desc = 'DELETE', f"{actor_name} đã xóa voucher{suffix}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật thông tin voucher{suffix}"

    elif '/api/facility/' in clean:
        module = 'facility'
        if 'cleaning' in clean:
            action = 'CREATE' if method == 'POST' else 'UPDATE'
            desc = f"{actor_name} đã {'ghi nhận' if method == 'POST' else 'cập nhật'} vệ sinh sân{suffix}"
        elif 'maintenance' in clean:
            action = 'CREATE' if method == 'POST' else ('DELETE' if method == 'DELETE' else 'UPDATE')
            desc = f"{actor_name} đã {'báo cáo' if method == 'POST' else ('xóa' if method == 'DELETE' else 'cập nhật')} bảo trì thiết bị{suffix}"
        elif 'lost' in clean:
            action = 'CREATE' if method == 'POST' else 'UPDATE'
            desc = f"{actor_name} đã {'ghi nhận' if method == 'POST' else 'cập nhật'} đồ thất lạc{suffix}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật vận hành cơ sở{suffix}"

    elif '/api/reviews/' in clean:
        module = 'review'
        action = 'CREATE' if method == 'POST' else ('DELETE' if method == 'DELETE' else 'UPDATE')
        desc = f"{actor_name} đã {'gửi' if method == 'POST' else ('xóa' if method == 'DELETE' else 'cập nhật')} đánh giá sân{suffix}"

    elif '/api/users/' in clean:
        module = 'user'
        if 'toggle-status' in clean:
            action, desc = 'UPDATE', f"{actor_name} đã khóa / mở khóa tài khoản{suffix}"
        elif 'roles/permissions' in clean:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật phân quyền vai trò"
        elif 'create-guest' in clean:
            action, desc = 'CREATE', f"{actor_name} đã thêm khách vãng lai{suffix}"
        elif method == 'DELETE':
            action, desc = 'DELETE', f"{actor_name} đã xóa tài khoản{suffix}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật thông tin tài khoản{suffix}"

    else:
        module = 'system'
        action = 'CREATE' if method == 'POST' else ('DELETE' if method == 'DELETE' else 'UPDATE')
        desc = f"{actor_name} đã thực hiện thao tác {action}{suffix}"

    return module, action, label, desc


class AuditLogMiddleware:
    """
    Tự động ghi nhận các thao tác thay đổi dữ liệu (POST/PUT/PATCH/DELETE) trên /api/
    với mô tả tiếng Việt dễ hiểu và chi tiết dữ liệu gửi lên.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        payload = {}
        path = request.path or ''
        is_candidate = (
            request.method in MUTATING_METHODS
            and path.startswith('/api/')
            and not path.startswith('/api/system/logs/')
        )
        if is_candidate:
            payload = _extract_request_payload(request)

        response = self.get_response(request)

        try:
            if is_candidate and not getattr(request, '_audit_logged', False):
                from utils.jwt_utils import get_authenticated_user
                actor = get_authenticated_user(request)
                actor_name = (
                    (getattr(actor, 'full_name', None) or getattr(actor, 'email', None) or 'Người dùng')
                    if actor is not None else 'Khách / Hệ thống'
                )
                resp_data = getattr(response, 'data', None)
                if not isinstance(resp_data, dict):
                    resp_data = {}

                module, action, label, desc = _resolve_human_summary(
                    path, request.method, payload, resp_data, actor_name
                )
                code = getattr(response, 'status_code', 200)
                status_str = 'success' if code < 400 else 'failed'
                if status_str == 'failed' and resp_data.get('error'):
                    desc = f"{desc} — Lỗi: {resp_data.get('error')}"

                sanitized_payload = _sanitize_dict(payload)
                changes_obj = {"du_lieu_gui_len": sanitized_payload} if sanitized_payload else None

                log_activity(
                    request=request,
                    actor=actor,
                    module=module,
                    action=action,
                    target_type=module,
                    target_label=label or path,
                    description=desc,
                    changes=changes_obj,
                    status=status_str,
                )
        except Exception:
            pass

        return response
