import json
import re
from .utils import log_activity


MUTATING_METHODS = {'POST', 'PUT', 'PATCH', 'DELETE'}
SENSITIVE_KEYS = {
    'password', 'password_hash', 'old_password', 'new_password',
    'confirm_password', 'token', 'access_token', 'otp_code',
}
UUID_RE = re.compile(r'([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})', re.I)

FIELD_LABELS_VI = {
    'field_name': 'Tên sân bóng',
    'field_type': 'Loại sân',
    'price_per_hour': 'Giá thuê / giờ',
    'is_available': 'Trạng thái hoạt động',
    'location': 'Địa chỉ sân',
    'status': 'Trạng thái',
    'payment_status': 'Trạng thái thanh toán',
    'total_price': 'Tổng tiền',
    'deposit_amount': 'Tiền cọc',
    'date': 'Ngày thi đấu',
    'booking_date': 'Ngày thi đấu',
    'time': 'Khung giờ',
    'time_slot': 'Khung giờ',
    'start_time': 'Giờ bắt đầu',
    'end_time': 'Giờ kết thúc',
    'customer_name': 'Tên khách hàng',
    'full_name': 'Họ và tên',
    'fullname': 'Họ và tên',
    'phone': 'Số điện thoại',
    'email': 'Gmail',
    'role': 'Vai trò',
    'is_active': 'Trạng thái tài khoản',
    'code': 'Mã voucher',
    'discount_value': 'Giá trị giảm',
    'discount_type': 'Loại giảm giá',
    'name': 'Tên',
    'price': 'Giá',
    'description': 'Mô tả',
    'notes': 'Ghi chú',
    'cleaner_name': 'Nhân viên vệ sinh',
    'issue_type': 'Loại sự cố',
    'priority': 'Mức độ ưu tiên',
    'cost': 'Chi phí sửa chữa',
    'resolved_at': 'Hoàn tất lúc',
}


def _format_value_vi(key, val):
    if val is None or val == '':
        return '—'
    if key == 'is_available':
        return 'Đang mở (Hoạt động)' if val else 'Tạm khóa (Ngừng nhận đặt)'
    if key == 'is_active':
        return 'Đang hoạt động' if val else 'Đã khóa'
    if isinstance(val, bool):
        return 'Có' if val else 'Không'
    if isinstance(val, list):
        return f"{len(val)} mục"
    if isinstance(val, dict):
        return ', '.join(f"{k}: {v}" for k, v in list(val.items())[:4])
    return str(val)[:180]


def _humanize_payload(data):
    if not isinstance(data, dict):
        return None
    out = {}
    for k, v in data.items():
        if str(k).lower() in SENSITIVE_KEYS:
            continue
        label = FIELD_LABELS_VI.get(k, k)
        out[label] = _format_value_vi(k, v)
    return out or None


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


def _lookup_target_from_db(path, payload, resp_data):
    clean = path.lower()
    m = UUID_RE.search(path)
    obj_id = m.group(1) if m else ''

    # 1. Tìm trực tiếp trong payload / response
    for src in (resp_data, payload):
        if not isinstance(src, dict):
            continue
        for key in (
            'field_name', 'name', 'title', 'full_name', 'fullname',
            'code', 'voucher_code', 'booking_code', 'email', 'phone',
            'service_name',
        ):
            if src.get(key):
                return str(src[key])[:150], obj_id
        if isinstance(src.get('data'), dict):
            for key in ('field_name', 'name', 'full_name', 'code', 'booking_code'):
                if src['data'].get(key):
                    return str(src['data'][key])[:150], obj_id

    # 2. Nếu chỉ truyền UUID trên URL -> tra nhanh tên đối tượng trong DB
    if obj_id:
        try:
            if '/api/football-fields/' in clean or '/api/fields/' in clean:
                from apps.fields.models import FootballFields
                name = FootballFields.objects.filter(id=obj_id).values_list('field_name', flat=True).first()
                if name:
                    return name, obj_id
            elif '/api/bookings/' in clean:
                from apps.bookings.models import Bookings
                b = Bookings.objects.filter(id=obj_id).select_related('field', 'customer').first()
                if b:
                    fname = b.field.field_name if b.field else ''
                    cname = b.customer.full_name if b.customer else ''
                    return f"{fname} ({cname})".strip(' ()'), obj_id
            elif '/api/users/' in clean:
                from apps.users.models import Customers
                u = Customers.objects.filter(id=obj_id).values_list('full_name', 'email').first()
                if u:
                    return u[0] or u[1], obj_id
            elif '/api/vouchers/' in clean:
                from apps.vouchers.models import Vouchers
                code = Vouchers.objects.filter(id=obj_id).values_list('code', flat=True).first()
                if code:
                    return f"Voucher {code}", obj_id
            elif '/api/services/' in clean:
                from apps.servicesadd.models import Services
                sname = Services.objects.filter(id=obj_id).values_list('name', flat=True).first()
                if sname:
                    return sname, obj_id
        except Exception:
            pass

    return '', obj_id


def _resolve_human_summary(path, method, payload, resp_data, actor_name):
    clean = path.lower()
    label, obj_id = _lookup_target_from_db(path, payload, resp_data)
    target_txt = f" '{label}'" if label else ""

    if '/api/football-fields/' in clean or '/api/fields/' in clean:
        module = 'field'
        if method == 'POST':
            action, desc = 'CREATE', f"{actor_name} đã thêm sân bóng mới{target_txt}"
        elif method == 'DELETE':
            action, desc = 'DELETE', f"{actor_name} đã xóa sân bóng{target_txt}"
        elif 'is_available' in payload and len(payload) == 1:
            action = 'UPDATE'
            if payload.get('is_available'):
                desc = f"{actor_name} đã mở hoạt động sân bóng{target_txt}"
            else:
                desc = f"{actor_name} đã tạm khóa sân bóng{target_txt}"
        else:
            action = 'UPDATE'
            changed_cols = [FIELD_LABELS_VI.get(k, k) for k in payload.keys() if k not in SENSITIVE_KEYS]
            col_hint = f" ({', '.join(changed_cols[:4])})" if changed_cols else ""
            desc = f"{actor_name} đã chỉnh sửa sân bóng{target_txt}{col_hint}"

    elif '/api/bookings/' in clean:
        module = 'booking'
        if 'cancel' in clean:
            action, desc = 'CANCEL', f"{actor_name} đã hủy đơn đặt sân{target_txt}"
        elif 'confirm' in clean or 'approve' in clean:
            action, desc = 'APPROVE', f"{actor_name} đã xác nhận đơn đặt sân{target_txt}"
        elif 'tournament' in clean:
            action = 'CREATE' if method == 'POST' else 'UPDATE'
            desc = f"{actor_name} đã {'tạo' if method == 'POST' else 'cập nhật'} yêu cầu giải đấu{target_txt}"
        elif method == 'POST':
            slot = payload.get('time') or payload.get('time_slot') or ''
            dt = payload.get('date') or payload.get('booking_date') or ''
            extra = f" ({dt} {slot})".strip() if (dt or slot) else ""
            action, desc = 'CREATE', f"{actor_name} đã đặt sân{target_txt}{extra}"
        elif method == 'DELETE':
            action, desc = 'DELETE', f"{actor_name} đã xóa đơn đặt sân{target_txt}"
        else:
            st = payload.get('status')
            st_hint = f" → trạng thái: {st}" if st else ""
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật đơn đặt sân{target_txt}{st_hint}"

    elif '/api/payments/' in clean:
        module = 'payment'
        if 'webhook' in clean or 'sepay' in clean:
            action, desc = 'APPROVE', f"Hệ thống xác nhận chuyển khoản QR thành công{target_txt}"
        else:
            action = 'CREATE' if method == 'POST' else 'UPDATE'
            desc = f"{actor_name} đã {'tạo' if method == 'POST' else 'cập nhật'} thanh toán{target_txt}"

    elif '/api/services/' in clean:
        module = 'service'
        if method == 'POST':
            action, desc = 'CREATE', f"{actor_name} đã thêm dịch vụ mới{target_txt}"
        elif method == 'DELETE':
            action, desc = 'DELETE', f"{actor_name} đã xóa dịch vụ{target_txt}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật dịch vụ{target_txt}"

    elif '/api/timeslots/' in clean:
        module = 'timeslot'
        if method == 'POST':
            action, desc = 'CREATE', f"{actor_name} đã thêm khung giờ / bảng giá{target_txt}"
        elif method == 'DELETE':
            action, desc = 'DELETE', f"{actor_name} đã xóa khung giờ{target_txt}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật khung giờ & giá thuê{target_txt}"

    elif '/api/vouchers/' in clean:
        module = 'voucher'
        if method == 'POST':
            action, desc = 'CREATE', f"{actor_name} đã tạo / phát voucher{target_txt}"
        elif method == 'DELETE':
            action, desc = 'DELETE', f"{actor_name} đã xóa voucher{target_txt}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật voucher{target_txt}"

    elif '/api/facility/' in clean:
        module = 'facility'
        if 'cleaning' in clean:
            st = payload.get('status_text') or payload.get('status') or ''
            st_hint = f" ({st})" if st else ""
            action = 'CREATE' if method == 'POST' else 'UPDATE'
            desc = f"{actor_name} đã cập nhật vệ sinh sân{target_txt}{st_hint}"
        elif 'maintenance' in clean:
            action = 'CREATE' if method == 'POST' else ('DELETE' if method == 'DELETE' else 'UPDATE')
            verb = 'báo cáo sự cố' if method == 'POST' else ('xóa phiếu' if method == 'DELETE' else 'cập nhật')
            desc = f"{actor_name} đã {verb} bảo trì sân{target_txt}"
        elif 'lost' in clean:
            action = 'CREATE' if method == 'POST' else 'UPDATE'
            desc = f"{actor_name} đã {'ghi nhận' if method == 'POST' else 'cập nhật'} đồ thất lạc{target_txt}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật vận hành cơ sở{target_txt}"

    elif '/api/reviews/' in clean:
        module = 'review'
        action = 'CREATE' if method == 'POST' else ('DELETE' if method == 'DELETE' else 'UPDATE')
        desc = f"{actor_name} đã {'gửi' if method == 'POST' else ('xóa' if method == 'DELETE' else 'cập nhật')} đánh giá sân{target_txt}"

    elif '/api/users/' in clean:
        module = 'user'
        if 'toggle-status' in clean:
            action, desc = 'UPDATE', f"{actor_name} đã khóa / mở khóa tài khoản{target_txt}"
        elif 'roles/permissions' in clean:
            action, desc = 'UPDATE', f"{actor_name} đã thay đổi ma trận phân quyền vai trò"
        elif 'create-guest' in clean:
            action, desc = 'CREATE', f"{actor_name} đã thêm khách vãng lai{target_txt}"
        elif method == 'DELETE':
            action, desc = 'DELETE', f"{actor_name} đã xóa tài khoản{target_txt}"
        else:
            action, desc = 'UPDATE', f"{actor_name} đã cập nhật thông tin tài khoản{target_txt}"

    else:
        module = 'system'
        action = 'CREATE' if method == 'POST' else ('DELETE' if method == 'DELETE' else 'UPDATE')
        desc = f"{actor_name} đã thực hiện thao tác {action}{target_txt}"

    return module, action, label, obj_id, desc


class AuditLogMiddleware:
    """
    Tự động ghi nhận các thao tác thay đổi dữ liệu (POST/PUT/PATCH/DELETE) trên /api/
    với mô tả tiếng Việt cụ thể và dữ liệu chi tiết.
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

                module, action, label, obj_id, desc = _resolve_human_summary(
                    path, request.method, payload, resp_data, actor_name
                )
                code = getattr(response, 'status_code', 200)
                status_str = 'success' if code < 400 else 'failed'
                if status_str == 'failed' and resp_data.get('error'):
                    desc = f"{desc} — Lỗi: {resp_data.get('error')}"

                human_changes = _humanize_payload(payload)

                log_activity(
                    request=request,
                    actor=actor,
                    module=module,
                    action=action,
                    target_type=module,
                    target_id=obj_id,
                    target_label=label,
                    description=desc,
                    changes=human_changes,
                    status=status_str,
                )
        except Exception:
            pass

        return response
