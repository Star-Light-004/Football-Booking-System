import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import PageHero from "../../components/PageHero/PageHero";
import axiosClient from "../../api/axiosClient";
import "./Profile.css";
import { updateUser, changePassword, getLoyaltyProfile } from "../../api/usersApi";
import { sendPasswordOtp } from "../../api/authApi";
import { getMyVouchers, getRedeemableVouchers, redeemVoucherWithPoints } from "../../api/vouchersApi";
import { LOYALTY_TIER_LIST, getLoyaltyTierBadge } from "../../utils/loyaltyUtils";
import { useToast, ToastContainer } from "../../components/Toast/Toast";

const Profile = () => {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [userVouchers, setUserVouchers] = useState([]);
  const [loyaltyData, setLoyaltyData] = useState(null);
  const [redeemableVouchers, setRedeemableVouchers] = useState([]);
  const [loyaltyTab, setLoyaltyTab] = useState("redeem");
  const [redeemingId, setRedeemingId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    email: "",
  });

  const [passwordData, setPasswordData] = useState({
    old_password: "",
    otp_code: "",
    new_password: "",
    confirm_password: "",
  });

  const [loading, setLoading] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpCountdown, setOtpCountdown] = useState(0);
  const [showOldPwd, setShowOldPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const { toasts, removeToast, toast } = useToast();

  useEffect(() => {
    if (location.hash === "#loyalty") {
      setLoyaltyTab("redeem");
      setTimeout(() => {
        document.getElementById("loyalty-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    }
  }, [location.hash]);

  useEffect(() => {
    if (otpCountdown <= 0) return;
    const t = setTimeout(() => setOtpCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [otpCountdown]);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      setFormData({
        full_name: parsedUser.full_name || parsedUser.fullname || "",
        phone: parsedUser.phone || "",
        email: parsedUser.email || "",
      });

      if (parsedUser.id) {
        axiosClient.get(`/bookings/user/${parsedUser.id}/`, { skipCache: true })
          .then((res) => setRecentBookings(Array.isArray(res.data) ? res.data.slice(0, 2) : []))
          .catch((error) => console.error("Lỗi tải lịch sử hoạt động:", error));

        getMyVouchers(parsedUser.id, "all")
          .then((res) => setUserVouchers(res.data?.vouchers || []))
          .catch((err) => console.error("Lỗi tải ví voucher:", err));

        getLoyaltyProfile(parsedUser.id)
          .then((res) => setLoyaltyData(res.data))
          .catch((err) => console.error("Lỗi tải điểm thưởng:", err));

        getRedeemableVouchers()
          .then((res) => setRedeemableVouchers(res.data?.vouchers || []))
          .catch((err) => console.error("Lỗi tải voucher đổi điểm:", err));
      }
    }
  }, []);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value,
    });
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      const response = await updateUser(user.id, formData);
      if (response.status === 200) {
        toast.success("Cập nhật hồ sơ thành công!");
        const updatedUser = {
          ...user,
          full_name: formData.full_name,
          fullname: formData.full_name,
          phone: formData.phone,
          email: formData.email,
        };
        setUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));
        window.dispatchEvent(new Event("userChanged"));
        setIsEditing(false);
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error(error.response?.data?.error || "Có lỗi xảy ra khi cập nhật hồ sơ!");
    } finally {
      setLoading(false);
    }
  };

  const handleSendChangePwdOtp = async () => {
    if (!user?.email) {
      toast.error("Tài khoản chưa liên kết Gmail để nhận mã OTP");
      return;
    }
    setOtpSending(true);
    try {
      const res = await sendPasswordOtp({ email: user.email, purpose: "change_password" });
      toast.success(res.data?.message || `Đã gửi mã OTP tới ${user.email}`);
      setOtpCountdown(45);
    } catch (err) {
      toast.error(err.response?.data?.error || "Không thể gửi mã OTP qua Gmail");
    } finally {
      setOtpSending(false);
    }
  };

  const handleSubmitPassword = async (e) => {
    e.preventDefault();
    if (!passwordData.otp_code.trim()) {
      toast.error("Vui lòng nhập mã OTP đã gửi về Gmail");
      return;
    }
    if (!passwordData.new_password) {
      toast.error("Vui lòng nhập mật khẩu mới");
      return;
    }
    if (passwordData.new_password.length < 8) {
      toast.error("Mật khẩu mới phải có tối thiểu 8 ký tự");
      return;
    }
    if (passwordData.new_password !== passwordData.confirm_password) {
      toast.error("Xác nhận mật khẩu mới không khớp");
      return;
    }

    setPwdLoading(true);
    try {
      const response = await changePassword(user.id, passwordData);
      if (response.status === 200) {
        toast.success("Đổi mật khẩu thành công!");
        setIsChangingPassword(false);
        setOtpCountdown(0);
        setPasswordData({
          old_password: "",
          otp_code: "",
          new_password: "",
          confirm_password: "",
        });
      }
    } catch (err) {
      console.error("Error changing password:", err);
      toast.error(err.response?.data?.error || "Đổi mật khẩu thất bại!");
    } finally {
      setPwdLoading(false);
    }
  };

  const handleRedeemVoucher = async (voucher) => {
    if (!user?.id) return;
    setRedeemingId(voucher.id);
    try {
      const res = await redeemVoucherWithPoints({
        voucher_id: voucher.id,
        customer_id: user.id,
      });
      toast.success(res.data?.message || "Đổi voucher thành công!");
      const [loyRes, vRes] = await Promise.all([
        getLoyaltyProfile(user.id),
        getMyVouchers(user.id, "all"),
      ]);
      setLoyaltyData(loyRes.data);
      setUserVouchers(vRes.data?.vouchers || []);
      window.dispatchEvent(new Event("userChanged"));
    } catch (err) {
      toast.error(err.response?.data?.error || "Không thể đổi voucher lúc này!");
    } finally {
      setRedeemingId(null);
    }
  };

  if (!user) return (
    <div className="profile-login-required">
      <div>
        <span className="material-symbols-outlined">lock</span>
        <h2>Vui lòng đăng nhập</h2>
        <p>Bạn cần đăng nhập để xem thông tin cá nhân.</p>
        <Link to="/login">Đăng nhập ngay</Link>
      </div>
    </div>
  );

  const displayName = user.full_name || user.fullname || "Người dùng";

  // Bản đồ hiển thị nhãn cho tất cả các vai trò
  const ROLE_LABELS = {
    admin:         'Quản trị viên',
    field_owner:   'Chủ sân',
    field_manager: 'Người quản lý sân',
    receptionist:  'Lễ tân',
    cashier:       'Nhân viên thu ngân',
    cleaner:       'Nhân viên dọn dẹp',
    service_staff: 'Nhân viên dịch vụ',
    maintenance:   'Nhân viên bảo trì sân',
    staff:         'Nhân viên',
    customer:      'Thành viên',
  };
  const roleLabel = user.is_admin ? 'Quản trị viên' : (ROLE_LABELS[user.role] || 'Thành viên');
  const isAdminRole = user.role === 'admin' || user.is_admin;
  const currentTierBadge = getLoyaltyTierBadge(
    loyaltyData?.lifetime_points ?? user?.lifetime_points ?? 0,
    loyaltyData?.tier_info?.current_tier
  );

  return (
    <div className="profile-page">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <PageHero
        breadcrumb={[{ label: "Trang chủ", to: "/" }, { label: "Tài khoản", to: "/profile" }, { label: "Thông tin của tôi" }]}
        eyebrow="TÀI KHOẢN CÁ NHÂN"
        title="Thông tin tài khoản & hồ sơ"
        description="Quản lý thông tin định danh, số điện thoại liên lạc và lịch sử giao dịch của bạn tại Football Booking."
      />

      <div className="profile-content">
        <section className="profile-identity-panel">
          <div className="profile-avatar">
            <span className="material-symbols-outlined">person</span>
            <span className="profile-avatar-status" />
          </div>
          <div className="profile-identity-copy">
            <h2>
              {displayName}
              <span className="profile-verified">
                <span className="material-symbols-outlined">verified</span>
                Tài khoản đã xác minh
              </span>
            </h2>
            <div className="profile-identity-tags">
              {user.role === "customer" && !isAdminRole ? (
                <span
                  className="profile-role-tag"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    background: currentTierBadge.bg,
                    color: currentTierBadge.color,
                    border: `1px solid ${currentTierBadge.border}`,
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: "15px" }}>
                    {currentTierBadge.icon}
                  </span>
                  {currentTierBadge.name}
                </span>
              ) : (
                <span className={`profile-role-tag ${isAdminRole ? "profile-role-tag--admin" : ""}`}>
                  {roleLabel}
                </span>
              )}
              {user.phone && (
                <span>
                  <span className="material-symbols-outlined">phone_iphone</span>
                  {user.phone}
                </span>
              )}
            </div>
          </div>
          <div className="profile-identity-actions">
            <button type="button" onClick={() => setIsEditing(true)} className="profile-edit-button">
              <span className="material-symbols-outlined">edit</span>
              Chỉnh sửa hồ sơ
            </button>
            <button type="button" onClick={() => setIsChangingPassword(true)} className="profile-change-pwd-button">
              <span className="material-symbols-outlined">lock_reset</span>
              Đổi mật khẩu
            </button>
          </div>
        </section>

        <div className="profile-main-grid">
          <section className="profile-info-panel">
            <div className="profile-panel-heading">
              <div>
                <span className="material-symbols-outlined">badge</span>
                <div>
                  <h2>Thông tin tài khoản</h2>
                  <p>Dữ liệu định danh được bảo mật tiêu chuẩn</p>
                </div>
              </div>
              <span className="profile-active-status">
                <span /> ĐANG HOẠT ĐỘNG
              </span>
            </div>
            <div className="profile-info-grid">
              <div className="profile-info-item">
                <span className="material-symbols-outlined">person</span>
                <div>
                  <small>HỌ VÀ TÊN</small>
                  <strong>{user.full_name || user.fullname || "Chưa cập nhật"}</strong>
                </div>
              </div>
              <div className="profile-info-item">
                <span className="material-symbols-outlined">call</span>
                <div>
                  <small>SỐ ĐIỆN THOẠI</small>
                  <strong>{user.phone || "Chưa cập nhật"}</strong>
                  {user.phone && <em>Thông tin liên hệ đặt sân</em>}
                </div>
              </div>
              <div className="profile-info-item">
                <span className="material-symbols-outlined">alternate_email</span>
                <div>
                  <small>ĐỊA CHỈ EMAIL</small>
                  <strong>{user.email || "Chưa cập nhật"}</strong>
                  {user.email && <em>Email nhận thông báo</em>}
                </div>
              </div>
              <div className="profile-info-item">
                <span className="material-symbols-outlined">tag</span>
                <div>
                  <small>MÃ TÀI KHOẢN</small>
                  <strong className="profile-user-id">#{user.id || "N/A"}</strong>
                  <em>Mã định danh hệ thống</em>
                </div>
              </div>
            </div>
          </section>

          <aside className="profile-activity-panel">
            <div className="profile-panel-heading">
              <div>
                <span className="material-symbols-outlined">history</span>
                <div>
                  <h2>Lịch sử hoạt động</h2>
                  <p>Xem lại các sân bóng bạn đã đặt</p>
                </div>
              </div>
              <span className="profile-activity-count">{recentBookings.length} lượt</span>
            </div>
            {recentBookings.length > 0 ? (
              <div className="profile-recent-list">
                {recentBookings.map((booking) => (
                  <Link key={booking.id} to={`/my-bookings/${booking.id}`} state={{ booking }} className="profile-recent-item">
                    <span className="material-symbols-outlined">sports_soccer</span>
                    <div>
                      <strong>{booking.fieldName}</strong>
                      <span>{booking.timeSlot} · {new Date(booking.bookingDate).toLocaleDateString("vi-VN")}</span>
                    </div>
                    <span className="profile-recent-price">{Number(booking.price || 0).toLocaleString("vi-VN")}đ</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="profile-no-activity">
                <span className="material-symbols-outlined">event_busy</span>
                <p>Chưa có lịch sử đặt sân.</p>
              </div>
            )}
            <Link to="/my-bookings" className="profile-history-link">
              Xem tất cả lịch sử đặt sân <span className="material-symbols-outlined">arrow_forward</span>
            </Link>
          </aside>
        </div>

        {/* ═══ ĐIỂM THƯỞNG & HẠNG THÀNH VIÊN (LOYALTY) ═══ */}
        <section id="loyalty-section" className="profile-loyalty-section">
          <div className="profile-loyalty-card">
            <div className="profile-loyalty-banner">
              <div className="profile-loyalty-top">
                <div>
                  <div className="profile-loyalty-eyebrow">CHƯƠNG TRÌNH KHÁCH HÀNG THÂN THIẾT</div>
                  <span
                    className="profile-tier-badge"
                    style={{
                      background: currentTierBadge.bg,
                      color: currentTierBadge.color,
                      border: `1px solid ${currentTierBadge.border}`,
                    }}
                  >
                    <span className="material-symbols-outlined">{currentTierBadge.icon}</span>
                    {currentTierBadge.name}
                  </span>
                  <p className="profile-loyalty-perk">
                    {loyaltyData?.tier_info?.current_tier?.perk || "Tích lũy 1 điểm cho mỗi 10.000đ thanh toán"}
                  </p>
                </div>

                <div className="profile-points-summary">
                  <div>
                    <small>Điểm khả dụng</small>
                    <strong>{(loyaltyData?.loyalty_points || 0).toLocaleString("vi-VN")} điểm</strong>
                  </div>
                  <div className="profile-points-divider" />
                  <div>
                    <small>Tổng tích lũy</small>
                    <span>{(loyaltyData?.lifetime_points || 0).toLocaleString("vi-VN")} điểm</span>
                  </div>
                </div>
              </div>

              <div className="profile-tier-progress">
                <div className="profile-tier-progress-labels">
                  <span>
                    {loyaltyData?.tier_info?.next_tier
                      ? `Còn ${loyaltyData.tier_info.points_to_next} điểm để lên ${loyaltyData.tier_info.next_tier.name}`
                      : "Bạn đang ở hạng thành viên cao nhất!"}
                  </span>
                  <span>{loyaltyData?.tier_info?.progress_percent || 0}%</span>
                </div>
                <div className="profile-tier-progress-track">
                  <div
                    className="profile-tier-progress-fill"
                    style={{ width: `${loyaltyData?.tier_info?.progress_percent || 0}%` }}
                  />
                </div>
              </div>

              <div className="profile-tier-milestones">
                {LOYALTY_TIER_LIST.map((t) => {
                  const reached = (loyaltyData?.lifetime_points || 0) >= t.min_points;
                  return (
                    <div key={t.key} className={`profile-milestone-pill ${reached ? "reached" : ""}`}>
                      <span className="material-symbols-outlined">{t.icon}</span>
                      <span>{t.shortName} ({t.min_points}+)</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="profile-loyalty-body">
              <div className="profile-loyalty-tabs">
                <button
                  type="button"
                  className={loyaltyTab === "redeem" ? "active" : ""}
                  onClick={() => setLoyaltyTab("redeem")}
                >
                  <span className="material-symbols-outlined">redeem</span>
                  Đổi điểm lấy Voucher ({redeemableVouchers.length})
                </button>
                <button
                  type="button"
                  className={loyaltyTab === "history" ? "active" : ""}
                  onClick={() => setLoyaltyTab("history")}
                >
                  <span className="material-symbols-outlined">history</span>
                  Lịch sử điểm ({loyaltyData?.transactions?.length || 0})
                </button>
              </div>

              {loyaltyTab === "redeem" ? (
                redeemableVouchers.length > 0 ? (
                  <div className="profile-redeem-grid">
                    {redeemableVouchers.map((rv) => {
                      const enough = (loyaltyData?.loyalty_points || 0) >= (rv.points_cost || 0);
                      const pctVal = Number(rv.discount_value || 0);
                      return (
                        <div key={rv.id} className="profile-redeem-card">
                          <div className="profile-redeem-accent" />
                          <div className="profile-redeem-content">
                            <div className="profile-redeem-head">
                              <span className="profile-redeem-cost">
                                <span className="material-symbols-outlined">stars</span>
                                {rv.points_cost} điểm
                              </span>
                              <span className="profile-redeem-expiry">HSD {rv.expiry_days || 30} ngày</span>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                              <span style={{
                                padding: "2px 8px",
                                borderRadius: "6px",
                                background: "#ecfdf5",
                                border: "1px dashed #10b981",
                                color: "#047857",
                                fontSize: "0.74rem",
                                fontWeight: 800,
                                letterSpacing: "0.03em",
                              }}>
                                {rv.code}
                              </span>
                              <h4 style={{ margin: 0 }}>{rv.title}</h4>
                            </div>
                            <p>
                              {rv.discount_type === "percent"
                                ? `Giảm ${pctVal}%${rv.max_discount ? ` (tối đa ${Number(rv.max_discount).toLocaleString("vi-VN")}đ)` : ""}`
                                : `Giảm ${Number(rv.discount_value).toLocaleString("vi-VN")}đ`}
                              {" • "}Đơn từ {Number(rv.min_booking_price || 0).toLocaleString("vi-VN")}đ
                            </p>
                            <button
                              type="button"
                              disabled={!enough || redeemingId === rv.id}
                              onClick={() => handleRedeemVoucher(rv)}
                              className="profile-redeem-btn"
                            >
                              {redeemingId === rv.id
                                ? "Đang đổi..."
                                : enough
                                ? "Đổi Voucher ngay"
                                : `Cần thêm ${rv.points_cost - (loyaltyData?.loyalty_points || 0)} điểm`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="profile-loyalty-empty">
                    Hiện chưa có voucher đổi điểm nào. Quản trị viên có thể bật đổi điểm trong mục Quản lý Voucher.
                  </div>
                )
              ) : loyaltyData?.transactions?.length > 0 ? (
                <div className="profile-points-history">
                  {loyaltyData.transactions.map((tx) => (
                    <div key={tx.id} className="profile-points-tx-row">
                      <div>
                        <strong>{tx.description}</strong>
                        <small>{tx.created_at ? new Date(tx.created_at).toLocaleString("vi-VN") : ""}</small>
                      </div>
                      <span className={tx.points >= 0 ? "pts-plus" : "pts-minus"}>
                        {tx.points >= 0 ? `+${tx.points}` : tx.points} điểm
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="profile-loyalty-empty">
                  Bạn chưa có giao dịch điểm thưởng nào. Đặt sân &amp; thanh toán để tích điểm ngay!
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ═══ KHO VOUCHER CỦA TÔI ═══ */}
        <section className="profile-voucher-section">
          <div className="profile-voucher-header">
            <div className="profile-voucher-title-wrap">
              <span className="material-symbols-outlined profile-voucher-icon">confirmation_number</span>
              <div>
                <h2>Kho Voucher & Ưu đãi</h2>
                <p>Mã giảm giá nhận được khi hoàn thành các lượt đặt sân</p>
              </div>
            </div>
            <span className="profile-voucher-badge">
              {userVouchers.filter((v) => v.is_valid_to_use).length} voucher khả dụng
            </span>
          </div>

          {userVouchers.length > 0 ? (
            <div className="profile-voucher-grid">
              {userVouchers.map((v) => {
                const isValid = v.is_valid_to_use;
                const isUsed = v.is_used;
                return (
                  <div
                    key={v.id}
                    className={`profile-voucher-card ${isValid ? "valid" : "expired"}`}
                  >
                    <div>
                      <div className="profile-voucher-card-top">
                        <span className="profile-voucher-code">
                          {v.code}
                        </span>
                        <span
                          className={`profile-voucher-status ${
                            isUsed ? "used" : isValid ? "active" : "expired"
                          }`}
                        >
                          {isUsed ? "Đã sử dụng" : isValid ? "Khả dụng" : "Đã hết hạn"}
                        </span>
                      </div>
                      <div className="profile-voucher-card-title">
                        {v.title}
                      </div>
                      <div className="profile-voucher-card-desc">
                        {v.discount_type === "percent"
                          ? `Giảm ${v.discount_value}% (Tối đa ${Number(v.max_discount || 0).toLocaleString("vi-VN")}đ)`
                          : `Giảm ${Number(v.discount_value).toLocaleString("vi-VN")}đ`}
                      </div>
                    </div>

                    <div className="profile-voucher-card-bottom">
                      <span>Đơn từ {Number(v.min_booking_price || 0).toLocaleString("vi-VN")}đ</span>
                      <span>HSD: {new Date(v.valid_until).toLocaleDateString("vi-VN")}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="profile-voucher-empty">
              <span className="material-symbols-outlined">savings</span>
              <p>Chưa có voucher nào trong ví</p>
              <small>
                Hoàn thành một lượt đặt sân bóng để nhận ngay voucher giảm giá cho các trận đấu tiếp theo!
              </small>
            </div>
          )}
        </section>

        {/* ═══ Modal Chỉnh sửa hồ sơ ═══ */}
        {isEditing && (
          <div className="profile-modal-overlay">
            <div className="profile-edit-modal">
              <div className="profile-modal-header">
                <h3>Chỉnh sửa hồ sơ</h3>
                <button
                  onClick={() => setIsEditing(false)}
                  type="button"
                  className="profile-modal-close"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <form onSubmit={handleUpdateProfile} className="profile-edit-form">
                <div>
                  <label htmlFor="profile-full-name">Họ và tên</label>
                  <div className="profile-input-wrap">
                    <span className="material-symbols-outlined">person</span>
                    <input
                      id="profile-full-name"
                      type="text"
                      name="full_name"
                      value={formData.full_name}
                      onChange={handleInputChange}
                      placeholder="Nhập họ và tên..."
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-phone">Số điện thoại</label>
                  <div className="profile-input-wrap">
                    <span className="material-symbols-outlined">call</span>
                    <input
                      id="profile-phone"
                      type="text"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="Nhập số điện thoại..."
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-email">Địa chỉ Email</label>
                  <div className="profile-input-wrap">
                    <span className="material-symbols-outlined">mail</span>
                    <input
                      id="profile-email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Nhập địa chỉ email..."
                    />
                  </div>
                </div>

                <div className="profile-modal-actions">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="profile-modal-cancel"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="profile-modal-save"
                  >
                    {loading ? "Đang lưu..." : "Lưu thay đổi"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ═══ Modal Đổi mật khẩu ═══ */}
        {isChangingPassword && (
          <div className="profile-modal-overlay">
            <div className="profile-edit-modal">
              <div className="profile-modal-header">
                <h3>Đổi mật khẩu tài khoản</h3>
                <button
                  onClick={() => setIsChangingPassword(false)}
                  type="button"
                  className="profile-modal-close"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <form onSubmit={handleSubmitPassword} className="profile-edit-form">
                <div className="profile-otp-gmail-pill">
                  <span className="material-symbols-outlined">mail</span>
                  <span>Gmail nhận mã OTP: <strong>{user?.email || "Chưa liên kết Gmail"}</strong></span>
                </div>

                <div>
                  <label htmlFor="profile-old-pwd">Mật khẩu hiện tại</label>
                  <div className="profile-input-wrap">
                    <span className="material-symbols-outlined">key</span>
                    <input
                      id="profile-old-pwd"
                      type={showOldPwd ? "text" : "password"}
                      name="old_password"
                      value={passwordData.old_password}
                      onChange={handlePasswordChange}
                      placeholder="Bỏ trống nếu đăng nhập Google lần đầu..."
                    />
                    <button
                      type="button"
                      className="profile-pwd-toggle"
                      onClick={() => setShowOldPwd((v) => !v)}
                      aria-label={showOldPwd ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      <span className="material-symbols-outlined">
                        {showOldPwd ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-otp-code">Mã OTP xác thực (6 chữ số)</label>
                  <div className="profile-otp-row">
                    <div className="profile-input-wrap">
                      <span className="material-symbols-outlined">mark_email_read</span>
                      <input
                        id="profile-otp-code"
                        type="text"
                        name="otp_code"
                        maxLength={6}
                        value={passwordData.otp_code}
                        onChange={handlePasswordChange}
                        placeholder="Nhập mã OTP từ Gmail..."
                        required
                        style={{ letterSpacing: "0.14em", fontWeight: 700 }}
                      />
                    </div>
                    <button
                      type="button"
                      className="profile-otp-send-btn"
                      onClick={handleSendChangePwdOtp}
                      disabled={otpSending || otpCountdown > 0}
                    >
                      {otpSending
                        ? "Đang gửi..."
                        : otpCountdown > 0
                        ? `Gửi lại (${otpCountdown}s)`
                        : "Gửi mã OTP"}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-new-pwd">Mật khẩu mới (tối thiểu 8 ký tự)</label>
                  <div className="profile-input-wrap">
                    <span className="material-symbols-outlined">lock</span>
                    <input
                      id="profile-new-pwd"
                      type={showNewPwd ? "text" : "password"}
                      name="new_password"
                      value={passwordData.new_password}
                      onChange={handlePasswordChange}
                      placeholder="Nhập mật khẩu mới..."
                      required
                    />
                    <button
                      type="button"
                      className="profile-pwd-toggle"
                      onClick={() => setShowNewPwd((v) => !v)}
                      aria-label={showNewPwd ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      <span className="material-symbols-outlined">
                        {showNewPwd ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-confirm-pwd">Xác nhận mật khẩu mới</label>
                  <div className="profile-input-wrap">
                    <span className="material-symbols-outlined">lock_clock</span>
                    <input
                      id="profile-confirm-pwd"
                      type={showConfirmPwd ? "text" : "password"}
                      name="confirm_password"
                      value={passwordData.confirm_password}
                      onChange={handlePasswordChange}
                      placeholder="Nhập lại mật khẩu mới..."
                      required
                    />
                    <button
                      type="button"
                      className="profile-pwd-toggle"
                      onClick={() => setShowConfirmPwd((v) => !v)}
                      aria-label={showConfirmPwd ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      <span className="material-symbols-outlined">
                        {showConfirmPwd ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="profile-modal-actions">
                  <button
                    type="button"
                    onClick={() => setIsChangingPassword(false)}
                    className="profile-modal-cancel"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={pwdLoading}
                    className="profile-modal-save"
                  >
                    {pwdLoading ? "Đang xử lý..." : "Xác nhận đổi mật khẩu"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
