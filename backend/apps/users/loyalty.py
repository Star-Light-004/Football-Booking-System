from django.db import transaction
from django.db.models import F
from .models import Customers, LoyaltyPointTransaction


LOYALTY_TIERS = [
    {
        'key': 'dong',
        'name': 'Thành viên Đồng',
        'icon': 'military_tech',
        'min_points': 0,
        'discount_percent': 0,
        'color': '#b45309',
        'bg': '#fef3c7',
        'border': '#fcd34d',
        'perk': 'Tích lũy 1 điểm cho mỗi 10.000đ thanh toán',
    },
    {
        'key': 'bac',
        'name': 'Thành viên Bạc',
        'icon': 'verified',
        'min_points': 100,
        'discount_percent': 3,
        'color': '#475569',
        'bg': '#f1f5f9',
        'border': '#cbd5e1',
        'perk': 'Ưu đãi thành viên Bạc & đổi voucher độc quyền',
    },
    {
        'key': 'vang',
        'name': 'Thành viên Vàng',
        'icon': 'emoji_events',
        'min_points': 300,
        'discount_percent': 5,
        'color': '#a16207',
        'bg': '#fef9c3',
        'border': '#fde047',
        'perk': 'Ưu tiên giữ chỗ giờ đẹp & kho voucher Vàng',
    },
    {
        'key': 'kim_cuong',
        'name': 'Thành viên Kim Cương',
        'icon': 'diamond',
        'min_points': 700,
        'discount_percent': 10,
        'color': '#0284c7',
        'bg': '#e0f2fe',
        'border': '#7dd3fc',
        'perk': 'Hạng cao nhất · Đặc quyền VIP & quà tặng định kỳ',
    },
]


def get_loyalty_tier_info(lifetime_points):
    pts = max(0, int(lifetime_points or 0))
    current = LOYALTY_TIERS[0]
    next_tier = None

    for idx, tier in enumerate(LOYALTY_TIERS):
        if pts >= tier['min_points']:
            current = tier
            next_tier = LOYALTY_TIERS[idx + 1] if idx + 1 < len(LOYALTY_TIERS) else None

    if next_tier:
        span = max(1, next_tier['min_points'] - current['min_points'])
        progress = min(100, max(0, round(((pts - current['min_points']) / span) * 100)))
        points_to_next = max(0, next_tier['min_points'] - pts)
    else:
        progress = 100
        points_to_next = 0

    return {
        'current_tier': current,
        'next_tier': next_tier,
        'progress_percent': progress,
        'points_to_next': points_to_next,
    }


def award_loyalty_points_for_booking(booking, paid_amount=None, request=None):
    """
    Cộng điểm thưởng tự động (10.000đ = 1 điểm) khi đơn đặt sân thanh toán/hoàn thành.
    Idempotent: mỗi booking chỉ cộng 1 lần duy nhất.
    """
    try:
        if not booking or not getattr(booking, 'customer_id', None):
            return 0
        customer = Customers.objects.filter(id=booking.customer_id).first()
        if not customer or not customer.password_hash:
            # Không cộng điểm cho khách vãng lai chưa có tài khoản
            return 0

        if LoyaltyPointTransaction.objects.filter(booking_id=booking.id, tx_type='earn').exists():
            return 0

        amount = float(paid_amount if paid_amount is not None else (booking.total_price or 0))
        earned = int(amount // 10000)
        if earned <= 0:
            return 0

        field_name = booking.field.field_name if getattr(booking, 'field', None) else 'Sân bóng'
        desc = f"Tích điểm từ đơn đặt sân {field_name} ({amount:,.0f}đ)"

        with transaction.atomic():
            Customers.objects.filter(id=customer.id).update(
                loyalty_points=F('loyalty_points') + earned,
                lifetime_points=F('lifetime_points') + earned,
            )
            LoyaltyPointTransaction.objects.create(
                customer=customer,
                booking_id=booking.id,
                points=earned,
                tx_type='earn',
                description=desc,
            )

        try:
            from apps.system.utils import log_activity
            log_activity(
                request=request,
                actor=customer,
                module='user',
                action='UPDATE',
                target_type='Customers',
                target_id=str(customer.id),
                target_label=customer.full_name,
                description=f"{customer.full_name} được cộng +{earned} điểm thưởng từ đơn đặt sân {field_name}",
            )
        except Exception:
            pass

        return earned
    except Exception as err:
        print("Loyalty award error:", err)
        return 0
