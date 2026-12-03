import React, { useEffect, useState } from "react";
import AdminSidebar from "../../../components/AdminSidebar/AdminSidebar";
import { useToast, ToastContainer } from "../../../components/Toast/Toast";

function TopHeader({ onRefresh }) {
  return (
    <header className="top-header">
      <div className="search-wrapper" />
      <div className="header-actions">
        <button className="icon-btn" type="button" title="Làm mới cấu hình" onClick={onRefresh}>
          <span className="material-symbols-outlined">refresh</span>
        </button>
      </div>
    </header>
  );
}
import {
  getSystemSettings,
  updateSystemSettings,
  resetSystemSettings,
} from "../../../api/systemApi";
import "../dashboard/dashboard.css";
import "../users/users.css";
import "./SystemPages.css";

const TABS = [
  { key: "general", label: "Thông tin cụm sân", icon: "stadium" },
  { key: "booking", label: "Đặt sân & Vận hành", icon: "event_available" },
  { key: "payment", label: "Thanh toán & QR", icon: "qr_code_2" },
  { key: "security", label: "Bảo mật & Bảo trì", icon: "shield" },
];

export default function SystemSettings() {
  const { toasts, removeToast, toast } = useToast();
  const [activeTab, setActiveTab] = useState("general");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    general: {
      site_name: "Sân Bóng Hải Châu",
      hotline: "",
      email: "",
      address: "",
      open_time: "05:00",
      close_time: "23:00",
      announcement: "",
    },
    booking: {
      qr_hold_minutes: 10,
      deposit_percent: 50,
      cancel_before_hours: 2,
      allow_customer_cancel: true,
      auto_cleaning_after_match: true,
    },
    payment: {
      bank_code: "MB",
      bank_account_no: "",
      bank_account_name: "",
      transfer_prefix: "SBHC",
      enable_qr_payment: true,
      enable_cash_payment: true,
    },
    security: {
      maintenance_mode: false,
      maintenance_message: "",
      otp_expire_minutes: 10,
      otp_cooldown_seconds: 45,
      log_retention_days: 90,
    },
  });

  const loadSettings = async () => {
    setLoading(true);
    try {
      const res = await getSystemSettings();
      if (res.data?.settings) {
        setSettings(res.data.settings);
      }
    } catch (err) {
      toast.error("Không thể tải cài đặt hệ thống");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const updateField = (group, field, value) => {
    setSettings((prev) => ({
      ...prev,
      [group]: {
        ...prev[group],
        [field]: value,
      },
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateSystemSettings(settings);
      if (res.data?.settings) setSettings(res.data.settings);
      toast.success(res.data?.message || "Đã lưu cài đặt hệ thống!");
    } catch (err) {
      toast.error(err.response?.data?.error || "Lưu cài đặt thất bại!");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm("Bạn có chắc muốn khôi phục toàn bộ cài đặt về mặc định?")) return;
    setSaving(true);
    try {
      const res = await resetSystemSettings();
      if (res.data?.settings) setSettings(res.data.settings);
      toast.success("Đã khôi phục cài đặt mặc định!");
    } catch (err) {
      toast.error(err.response?.data?.error || "Không thể khôi phục cài đặt!");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AdminSidebar />
      <TopHeader onRefresh={loadSettings} />
      <main className="main-content admin-dashboard-main users-admin-main">
        <ToastContainer toasts={toasts} onRemove={removeToast} />
        <div className="content-area">
          <div className="page-heading">
            <div className="page-heading-copy">
              <span className="dashboard-eyebrow">
                HỆ THỐNG <span>›</span> CÀI ĐẶT HỆ THỐNG
              </span>
              <h2>Cài đặt Hệ thống</h2>
              <p>Quản lý thông tin cụm sân, quy định đặt/hủy sân, cấu hình thanh toán QR và bảo trì.</p>
            </div>
            <div className="dashboard-heading-actions">
              <button
                type="button"
                className="btn-export"
                onClick={handleReset}
                disabled={saving}
              >
                <span className="material-symbols-outlined">restart_alt</span>
                Khôi phục mặc định
              </button>
            </div>
          </div>

          <div className="users-mode-tabs">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`users-mode-tab ${activeTab === tab.key ? "active" : ""}`}
                onClick={() => setActiveTab(tab.key)}
              >
                <span className="material-symbols-outlined">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="system-card">Đang tải cấu hình hệ thống...</div>
          ) : (
            <form onSubmit={handleSave} className="system-card">
              {activeTab === "general" && (
                <>
                  <div className="system-card-header">
                    <div>
                      <h3>Thông tin cụm sân & Thương hiệu</h3>
                      <p>Hiển thị trên hóa đơn, email OTP và thông tin liên hệ khách hàng.</p>
                    </div>
                  </div>
                  <div className="system-form-grid">
                    <div className="system-form-field">
                      <label>Tên cụm sân</label>
                      <input
                        type="text"
                        value={settings.general.site_name || ""}
                        onChange={(e) => updateField("general", "site_name", e.target.value)}
                      />
                    </div>
                    <div className="system-form-field">
                      <label>Hotline hỗ trợ</label>
                      <input
                        type="text"
                        value={settings.general.hotline || ""}
                        onChange={(e) => updateField("general", "hotline", e.target.value)}
                      />
                    </div>
                    <div className="system-form-field">
                      <label>Email liên hệ</label>
                      <input
                        type="email"
                        value={settings.general.email || ""}
                        onChange={(e) => updateField("general", "email", e.target.value)}
                      />
                    </div>
                    <div className="system-form-field">
                      <label>Địa chỉ cụm sân</label>
                      <input
                        type="text"
                        value={settings.general.address || ""}
                        onChange={(e) => updateField("general", "address", e.target.value)}
                      />
                    </div>
                    <div className="system-form-field">
                      <label>Giờ mở cửa mặc định</label>
                      <input
                        type="time"
                        value={settings.general.open_time || "05:00"}
                        onChange={(e) => updateField("general", "open_time", e.target.value)}
                      />
                    </div>
                    <div className="system-form-field">
                      <label>Giờ đóng cửa mặc định</label>
                      <input
                        type="time"
                        value={settings.general.close_time || "23:00"}
                        onChange={(e) => updateField("general", "close_time", e.target.value)}
                      />
                    </div>
                    <div className="system-form-field full">
                      <label>Thông báo chung (để trống nếu không hiển thị)</label>
                      <textarea
                        rows={2}
                        placeholder="Ví dụ: Khuyến mãi giảm 15% khung giờ trưa 12:00 - 15:00..."
                        value={settings.general.announcement || ""}
                        onChange={(e) => updateField("general", "announcement", e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}

              {activeTab === "booking" && (
                <>
                  <div className="system-card-header">
                    <div>
                      <h3>Quy định Đặt sân & Vận hành</h3>
                      <p>Kiểm soát thời gian giữ chỗ, tỉ lệ đặt cọc và tự động hóa sau ca đá.</p>
                    </div>
                  </div>
                  <div className="system-form-grid">
                    <div className="system-form-field">
                      <label>Thời gian giữ chỗ chờ thanh toán QR (phút)</label>
                      <input
                        type="number"
                        min={3}
                        max={60}
                        value={settings.booking.qr_hold_minutes ?? 10}
                        onChange={(e) => updateField("booking", "qr_hold_minutes", Number(e.target.value))}
                      />
                    </div>
                    <div className="system-form-field">
                      <label>Tỉ lệ đặt cọc mặc định (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={settings.booking.deposit_percent ?? 50}
                        onChange={(e) => updateField("booking", "deposit_percent", Number(e.target.value))}
                      />
                    </div>
                    <div className="system-form-field">
                      <label>Cho phép hủy sân trước giờ đá tối thiểu (giờ)</label>
                      <input
                        type="number"
                        min={0}
                        max={72}
                        value={settings.booking.cancel_before_hours ?? 2}
                        onChange={(e) => updateField("booking", "cancel_before_hours", Number(e.target.value))}
                      />
                    </div>
                    <div className="system-form-field full">
                      <div className="system-toggle-row">
                        <div className="system-toggle-info">
                          <strong>Cho phép khách hàng tự hủy đơn trực tuyến</strong>
                          <span>Khách có thể bấm hủy đơn trong trang Lịch sử đặt sân nếu đạt thời hạn quy định.</span>
                        </div>
                        <label className="system-switch">
                          <input
                            type="checkbox"
                            checked={Boolean(settings.booking.allow_customer_cancel)}
                            onChange={(e) => updateField("booking", "allow_customer_cancel", e.target.checked)}
                          />
                          <span className="system-slider" />
                        </label>
                      </div>
                    </div>
                    <div className="system-form-field full">
                      <div className="system-toggle-row">
                        <div className="system-toggle-info">
                          <strong>Tự động chuyển trạng thái cần vệ sinh sau ca đá</strong>
                          <span>Khi hết giờ thi đấu, sân tự động xuất hiện ở danh sách Cần dọn gấp.</span>
                        </div>
                        <label className="system-switch">
                          <input
                            type="checkbox"
                            checked={Boolean(settings.booking.auto_cleaning_after_match)}
                            onChange={(e) => updateField("booking", "auto_cleaning_after_match", e.target.checked)}
                          />
                          <span className="system-slider" />
                        </label>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {activeTab === "payment" && (
                <>
                  <div className="system-card-header">
                    <div>
                      <h3>Cấu hình Thanh toán & Tài khoản ngân hàng</h3>
                      <p>Thông tin hiển thị trên mã QR chuyển khoản và phương thức thanh toán được bật.</p>
                    </div>
                  </div>
                  <div className="system-form-grid">
                    <div className="system-form-field">
                      <label>Mã ngân hàng (Bank Code)</label>
                      <input
                        type="text"
                        placeholder="Ví dụ: MB, VCB, TCB, ACB..."
                        value={settings.payment.bank_code || ""}
                        onChange={(e) => updateField("payment", "bank_code", e.target.value)}
                      />
                    </div>
                    <div className="system-form-field">
                      <label>Số tài khoản nhận tiền</label>
                      <input
                        type="text"
                        value={settings.payment.bank_account_no || ""}
                        onChange={(e) => updateField("payment", "bank_account_no", e.target.value)}
                      />
                    </div>
                    <div className="system-form-field">
                      <label>Tên chủ tài khoản</label>
                      <input
                        type="text"
                        value={settings.payment.bank_account_name || ""}
                        onChange={(e) => updateField("payment", "bank_account_name", e.target.value)}
                      />
                    </div>
                    <div className="system-form-field">
                      <label>Tiền tố nội dung chuyển khoản</label>
                      <input
                        type="text"
                        value={settings.payment.transfer_prefix || "SBHC"}
                        onChange={(e) => updateField("payment", "transfer_prefix", e.target.value)}
                      />
                    </div>
                    <div className="system-form-field full">
                      <div className="system-toggle-row">
                        <div className="system-toggle-info">
                          <strong>Bật thanh toán chuyển khoản QR (VietQR / SePay)</strong>
                          <span>Cho phép khách quét mã QR thanh toán trực tuyến khi đặt sân.</span>
                        </div>
                        <label className="system-switch">
                          <input
                            type="checkbox"
                            checked={Boolean(settings.payment.enable_qr_payment)}
                            onChange={(e) => updateField("payment", "enable_qr_payment", e.target.checked)}
                          />
                          <span className="system-slider" />
                        </label>
                      </div>
                    </div>
                    <div className="system-form-field full">
                      <div className="system-toggle-row">
                        <div className="system-toggle-info">
                          <strong>Bật thanh toán tiền mặt tại quầy</strong>
                          <span>Cho phép lễ tân / thu ngân xác nhận thu tiền mặt trực tiếp.</span>
                        </div>
                        <label className="system-switch">
                          <input
                            type="checkbox"
                            checked={Boolean(settings.payment.enable_cash_payment)}
                            onChange={(e) => updateField("payment", "enable_cash_payment", e.target.checked)}
                          />
                          <span className="system-slider" />
                        </label>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {activeTab === "security" && (
                <>
                  <div className="system-card-header">
                    <div>
                      <h3>Bảo mật, OTP & Chế độ bảo trì</h3>
                      <p>Quản lý thời hạn OTP Gmail, thời gian lưu trữ nhật ký và chế độ bảo trì.</p>
                    </div>
                  </div>
                  <div className="system-form-grid">
                    <div className="system-form-field">
                      <label>Thời hạn hiệu lực mã OTP Gmail (phút)</label>
                      <input
                        type="number"
                        min={3}
                        max={30}
                        value={settings.security.otp_expire_minutes ?? 10}
                        onChange={(e) => updateField("security", "otp_expire_minutes", Number(e.target.value))}
                      />
                    </div>
                    <div className="system-form-field">
                      <label>Thời gian chờ gửi lại OTP (giây)</label>
                      <input
                        type="number"
                        min={15}
                        max={300}
                        value={settings.security.otp_cooldown_seconds ?? 45}
                        onChange={(e) => updateField("security", "otp_cooldown_seconds", Number(e.target.value))}
                      />
                    </div>
                    <div className="system-form-field">
                      <label>Số ngày lưu trữ nhật ký hệ thống (ngày)</label>
                      <input
                        type="number"
                        min={7}
                        max={365}
                        value={settings.security.log_retention_days ?? 90}
                        onChange={(e) => updateField("security", "log_retention_days", Number(e.target.value))}
                      />
                    </div>
                    <div className="system-form-field full">
                      <div className="system-toggle-row">
                        <div className="system-toggle-info">
                          <strong>Chế độ bảo trì hệ thống</strong>
                          <span>Khi bật, khách hàng sẽ thấy thông báo bảo trì (trang quản trị vẫn hoạt động bình thường).</span>
                        </div>
                        <label className="system-switch">
                          <input
                            type="checkbox"
                            checked={Boolean(settings.security.maintenance_mode)}
                            onChange={(e) => updateField("security", "maintenance_mode", e.target.checked)}
                          />
                          <span className="system-slider" />
                        </label>
                      </div>
                    </div>
                    <div className="system-form-field full">
                      <label>Nội dung thông báo khi bảo trì</label>
                      <textarea
                        rows={2}
                        value={settings.security.maintenance_message || ""}
                        onChange={(e) => updateField("security", "maintenance_message", e.target.value)}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="system-actions-bar">
                <button
                  type="button"
                  className="btn-sys-secondary"
                  onClick={handleReset}
                  disabled={saving}
                >
                  <span className="material-symbols-outlined">restart_alt</span>
                  Khôi phục mặc định
                </button>
                <button
                  type="submit"
                  className="btn-sys-primary"
                  disabled={saving}
                >
                  <span className="material-symbols-outlined">save</span>
                  {saving ? "Đang lưu..." : "Lưu cài đặt"}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
