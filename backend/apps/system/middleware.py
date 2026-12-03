from .utils import log_activity


MUTATING_METHODS = {'POST', 'PUT', 'PATCH', 'DELETE'}


def _resolve_module_and_action(path, method):
    clean = path.lower()
    if '/api/bookings/' in clean:
        module = 'booking'
    elif '/api/payments/' in clean:
        module = 'payment'
    elif '/api/football-fields/' in clean or '/api/fields/' in clean:
        module = 'field'
    elif '/api/services/' in clean:
        module = 'service'
    elif '/api/timeslots/' in clean:
        module = 'timeslot'
    elif '/api/vouchers/' in clean:
        module = 'voucher'
    elif '/api/facility/' in clean:
        module = 'facility'
    elif '/api/reviews/' in clean:
        module = 'review'
    elif '/api/users/' in clean:
        module = 'user'
    elif '/api/system/' in clean:
        module = 'settings'
    else:
        module = 'system'

    if 'cancel' in clean:
        action = 'CANCEL'
    elif 'approve' in clean or 'confirm' in clean:
        action = 'APPROVE'
    elif 'reject' in clean:
        action = 'REJECT'
    elif 'export' in clean:
        action = 'EXPORT'
    elif method == 'POST':
        action = 'CREATE'
    elif method in ('PUT', 'PATCH'):
        action = 'UPDATE'
    elif method == 'DELETE':
        action = 'DELETE'
    else:
        action = method

    return module, action


class AuditLogMiddleware:
    """
    Tự động ghi nhận các thao tác thay đổi dữ liệu (POST/PUT/PATCH/DELETE) trên /api/
    nếu view chưa gọi log_activity() tường minh.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)

        try:
            path = request.path or ''
            if (
                request.method in MUTATING_METHODS
                and path.startswith('/api/')
                and not getattr(request, '_audit_logged', False)
                and not path.startswith('/api/system/logs/')
            ):
                module, action = _resolve_module_and_action(path, request.method)
                status_str = 'success' if getattr(response, 'status_code', 200) < 400 else 'failed'
                code = getattr(response, 'status_code', 200)
                log_activity(
                    request=request,
                    module=module,
                    action=action,
                    target_type=module,
                    target_label=path,
                    description=f"Thao tác {action} trên {path} (HTTP {code})",
                    status=status_str,
                )
        except Exception:
            pass

        return response
