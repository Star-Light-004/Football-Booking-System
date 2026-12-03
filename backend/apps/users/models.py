import uuid
from django.db import models


class Customers(models.Model):

    class Role(models.TextChoices):
        CUSTOMER      = 'customer',      'Người dùng'
        FIELD_OWNER   = 'field_owner',   'Chủ sân'
        FIELD_MANAGER = 'field_manager', 'Người quản lý sân'
        RECEPTIONIST  = 'receptionist',  'Lễ tân'
        CASHIER       = 'cashier',       'Nhân viên thu ngân'
        CLEANER       = 'cleaner',       'Nhân viên dọn dẹp'
        SERVICE_STAFF = 'service_staff', 'Nhân viên dịch vụ'
        MAINTENANCE   = 'maintenance',   'Nhân viên bảo trì sân'
        ADMIN         = 'admin',         'Quản trị viên'


    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    full_name = models.CharField(max_length=150)
    password_hash = models.TextField(null=True, blank=True)
    phone = models.CharField(max_length=15, blank=True, null=True)
    email = models.CharField(max_length=100, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)

    # ── Phân quyền vai trò ──────────────────────────────────────────────────
    role = models.CharField(
        max_length=30,
        choices=Role.choices,
        default=Role.CUSTOMER,
        verbose_name='Vai trò',
    )

    # ── Trạng thái tài khoản ─────────────────────────────────────────────────
    is_active = models.BooleanField(
        default=True,
        verbose_name='Đang hoạt động',
        help_text='Bỏ chọn để khóa tài khoản người dùng.',
    )

    # ── Tích điểm & Hạng thành viên ──────────────────────────────────────────
    loyalty_points = models.IntegerField(default=0, verbose_name='Điểm khả dụng')
    lifetime_points = models.IntegerField(default=0, verbose_name='Tổng điểm tích lũy')

    class Meta:
        managed = True
        db_table = 'customers'
        verbose_name = 'Khách hàng'
        verbose_name_plural = 'Khách hàng'

    def __str__(self):
        return f"{self.full_name} ({self.get_role_display()})"

    @property
    def status(self):
        """Trả về trạng thái dạng chuỗi để tương thích với serializer cũ."""
        return 'active' if self.is_active else 'locked'


class RolePermission(models.Model):
    role = models.CharField(max_length=50, unique=True, verbose_name='Vai trò')
    permissions = models.JSONField(default=list, verbose_name='Danh sách quyền')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Cập nhật lúc')

    class Meta:
        managed = True
        db_table = 'role_permissions'
        verbose_name = 'Phân quyền vai trò'
        verbose_name_plural = 'Phân quyền vai trò'

    def __str__(self):
        return f"{self.role}: {len(self.permissions)} quyền"


class PasswordOTP(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.CharField(max_length=100, db_index=True)
    otp_code = models.CharField(max_length=6)
    purpose = models.CharField(max_length=30, default='reset_password')
    is_used = models.BooleanField(default=False)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        managed = True
        db_table = 'password_otps'
        verbose_name = 'Mã OTP mật khẩu'
        verbose_name_plural = 'Mã OTP mật khẩu'

    def __str__(self):
        return f"{self.email} ({self.purpose}) - {self.otp_code}"


class LoyaltyPointTransaction(models.Model):
    TX_TYPES = (
        ('earn', 'Tích điểm'),
        ('redeem', 'Đổi voucher'),
        ('adjust', 'Điều chỉnh'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    customer = models.ForeignKey(Customers, on_delete=models.CASCADE, related_name='point_transactions')
    booking_id = models.UUIDField(null=True, blank=True, db_index=True)
    points = models.IntegerField()
    tx_type = models.CharField(max_length=20, choices=TX_TYPES, default='earn')
    description = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        managed = True
        db_table = 'loyalty_point_transactions'
        ordering = ['-created_at']
        verbose_name = 'Giao dịch điểm thưởng'
        verbose_name_plural = 'Giao dịch điểm thưởng'

    def __str__(self):
        return f"{self.customer.full_name} ({self.points:+d}đ): {self.description}"