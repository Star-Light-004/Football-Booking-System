import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login, socialAuth, sendPasswordOtp, resetPasswordWithOtp } from "../../api/authApi";
import "./Login.css";
import { useToast, ToastContainer } from "../../components/Toast/Toast";

const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID || "383437703357-19e07jh06d4e2t2e3fl508j8l8kbfn96.apps.googleusercontent.com";

const Login = () => {

  const navigate = useNavigate();
  const { toasts, removeToast, toast } = useToast();

  const [formData, setFormData] = useState({
    identifier: "",
    password: ""
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Quên mật khẩu (OTP qua Gmail)
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotForm, setForgotForm] = useState({
    email: "",
    otp_code: "",
    new_password: "",
    confirm_password: "",
  });
  const [forgotOtpSending, setForgotOtpSending] = useState(false);
  const [forgotSubmitting, setForgotSubmitting] = useState(false);
  const [forgotOtpCountdown, setForgotOtpCountdown] = useState(0);

  useEffect(() => {
    if (!window.google) {
      const googleScript = document.createElement("script");
      googleScript.src = "https://accounts.google.com/gsi/client";
      googleScript.async = true;
      googleScript.defer = true;
      document.body.appendChild(googleScript);
    }
  }, []);

  useEffect(() => {
    if (forgotOtpCountdown <= 0) return;
    const t = setTimeout(() => setForgotOtpCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [forgotOtpCountdown]);

  // ✅ handle input
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.id]: e.target.value
    });
  };

  // ✅ submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await login({
        identifier: formData.identifier,
        password: formData.password
      });
      const userData = res.data.user;
      const token = res.data.token || userData?.token;
      if (token) {
        localStorage.setItem("access_token", token);
      }
      const ADMIN_ROLES = ["admin", "field_owner", "field_manager", "receptionist", "cashier", "cleaner", "service_staff", "maintenance"];

      if (ADMIN_ROLES.includes(userData.role)) {
        // ✅ Tài khoản quản trị: Lưu riêng vào "admin_user", KHÔNG ghi đè "user" của trang khách hàng
        localStorage.setItem("admin_user", JSON.stringify(userData));
        if (token) localStorage.setItem("admin_access_token", token);
        navigate("/admin/dashboard");
      } else {
        // ✅ Khách hàng: Lưu vào "user" và kích hoạt cập nhật Navbar trang chủ
        localStorage.setItem("user", JSON.stringify(userData));
        window.dispatchEvent(new Event("userChanged"));
        navigate("/");
      }

    } catch (err) {
      toast.error(err.response?.data?.error || "Tài khoản hoặc mật khẩu không chính xác!");
    }
  };

  // Đăng nhập bằng tài khoản Google (chọn tài khoản Google đang có)
  const handleGoogleLogin = () => {
    if (!window.google?.accounts?.oauth2) {
      toast.info("Đang kết nối dịch vụ Google Sign-In, vui lòng thử lại sau giây lát...");
      return;
    }

    try {
      setIsGoogleLoading(true);
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: "email profile openid",
        prompt: "select_account",
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            setIsGoogleLoading(false);
            if (tokenResponse.error === "popup_closed_by_user") {
              toast.warning("Bạn đã đóng cửa sổ chọn tài khoản Google.");
            } else {
              toast.error("Không thể kết nối tài khoản Google: " + tokenResponse.error);
            }
            return;
          }

          if (tokenResponse.access_token) {
            try {
              const googleInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
                headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
              });
              const googleUser = await googleInfoRes.json();

              if (googleUser?.email) {
                const res = await socialAuth({
                  provider: "google",
                  email: googleUser.email.trim().toLowerCase(),
                  fullname: googleUser.name ? googleUser.name.trim() : undefined,
                  access_token: tokenResponse.access_token,
                });
                const userData = res.data.user;
                const token = res.data.token || userData?.token;
                if (token) localStorage.setItem("access_token", token);

                const ADMIN_ROLES = ["admin", "field_owner", "field_manager", "receptionist", "cashier", "cleaner", "service_staff", "maintenance"];
                if (ADMIN_ROLES.includes(userData.role)) {
                  localStorage.setItem("admin_user", JSON.stringify(userData));
                  if (token) localStorage.setItem("admin_access_token", token);
                  navigate("/admin/dashboard");
                } else {
                  localStorage.setItem("user", JSON.stringify(userData));
                  window.dispatchEvent(new Event("userChanged"));
                  navigate("/");
                }
              } else {
                toast.error("Không tìm thấy email của tài khoản Google này!");
              }
            } catch (err) {
              toast.error(err.response?.data?.error || "Đăng nhập bằng Google thất bại!");
            } finally {
              setIsGoogleLoading(false);
            }
          } else {
            setIsGoogleLoading(false);
          }
        },
      });
      tokenClient.requestAccessToken({ prompt: "select_account" });
    } catch (err) {
      setIsGoogleLoading(false);
      toast.error("Không thể khởi động cửa sổ Google Sign-In!");
    }
  };

  // Gửi OTP quên mật khẩu qua Gmail
  const handleSendForgotOtp = async () => {
    const email = forgotForm.email.trim().toLowerCase();
    if (!email) {
      toast.error("Vui lòng nhập địa chỉ Gmail của tài khoản");
      return;
    }
    setForgotOtpSending(true);
    try {
      const res = await sendPasswordOtp({ email, purpose: "reset_password" });
      toast.success(res.data?.message || `Đã gửi mã OTP tới ${email}`);
      setForgotOtpCountdown(45);
    } catch (err) {
      toast.error(err.response?.data?.error || "Không thể gửi mã OTP qua Gmail");
    } finally {
      setForgotOtpSending(false);
    }
  };

  // Xác thực OTP và đặt lại mật khẩu mới
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!forgotForm.email.trim() || !forgotForm.otp_code.trim()) {
      toast.error("Vui lòng nhập Gmail và mã OTP");
      return;
    }
    if (forgotForm.new_password.length < 8) {
      toast.error("Mật khẩu mới phải có tối thiểu 8 ký tự");
      return;
    }
    if (forgotForm.new_password !== forgotForm.confirm_password) {
      toast.error("Xác nhận mật khẩu mới không khớp");
      return;
    }

    setForgotSubmitting(true);
    try {
      const res = await resetPasswordWithOtp({
        email: forgotForm.email.trim().toLowerCase(),
        otp_code: forgotForm.otp_code.trim(),
        new_password: forgotForm.new_password,
        confirm_password: forgotForm.confirm_password,
      });
      toast.success(res.data?.message || "Đặt lại mật khẩu thành công!");
      setShowForgotModal(false);
      setForgotOtpCountdown(0);
      setForgotForm({ email: "", otp_code: "", new_password: "", confirm_password: "" });
    } catch (err) {
      toast.error(err.response?.data?.error || "Đặt lại mật khẩu thất bại!");
    } finally {
      setForgotSubmitting(false);
    }
  };

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <div className="login-page">
        <div className="auth-card auth-card--login">
          <section className="auth-promo auth-promo--login">
            <div className="auth-promo-content">
              <span className="auth-promo-kicker"><span /> HỆ SINH THÁI ĐẶT SÂN SỐ</span>
              <h2>Chào mừng trở lại <em>sân cỏ!</em></h2>
              <p className="auth-promo-intro">Kết nối niềm đam mê bóng đá. Đặt sân siêu tốc, ghép kèo giao lưu, và trải nghiệm dịch vụ tiện ích hàng đầu.</p>
              <div className="auth-feature-list">
                <div><span className="material-symbols-outlined">schedule</span><p><strong>Giữ chỗ 24/7 tức thì</strong><small>Xem lịch trực tiếp theo thời gian thực và đặt sân không cần gọi điện.</small></p></div>
                <div><span className="material-symbols-outlined">local_offer</span><p><strong>Tích lũy điểm thưởng &amp; ưu đãi</strong><small>Nhận voucher giảm giá thuê sân, mua phụ kiện và thưởng tích điểm.</small></p></div>
                <div><span className="material-symbols-outlined">groups</span><p><strong>Tìm đối thủ &amp; bắt cặp nhanh</strong><small>Cộng đồng hơn 100.000+ đội bóng luôn sẵn sàng hữu mời tới.</small></p></div>
              </div>
              <div className="auth-promo-proof"><span className="material-symbols-outlined">verified_user</span><small>Đặt sân tiện lợi · Thông tin được bảo mật</small></div>
            </div>
          </section>

          <section className="auth-form-panel">
            <div className="auth-form-heading">
              <span className="auth-form-icon material-symbols-outlined">lock_open</span>
              <h1>Đăng nhập tài khoản</h1>
              <p>Đăng nhập để đặt sân bóng ngay hôm nay và quản lý lịch thi đấu.</p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field">
                <label htmlFor="identifier">Gmail hoặc Số điện thoại <b>*</b></label>
                <div className="auth-input-wrap">
                  <span className="material-symbols-outlined">mail</span>
                  <input id="identifier" onChange={handleChange} placeholder="name@gmail.com hoặc 0901234xxx" type="text" autoComplete="username" />
                </div>
              </div>

              <div className="auth-field">
                <div className="auth-label-row">
                  <label htmlFor="password">Mật khẩu <b>*</b></label>
                  <button
                    type="button"
                    onClick={() => {
                      const prefill = formData.identifier.includes("@") ? formData.identifier.trim() : "";
                      setForgotForm((prev) => ({ ...prev, email: prefill || prev.email }));
                      setShowForgotModal(true);
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      padding: 0,
                      color: "#059669",
                      fontWeight: 600,
                      fontSize: "0.875rem",
                      cursor: "pointer",
                    }}
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <div className="auth-input-wrap">
                  <span className="material-symbols-outlined">lock</span>
                  <input id="password" onChange={handleChange} placeholder="Nhập mật khẩu của bạn" type={showPassword ? "text" : "password"} autoComplete="current-password" />
                  <button className="auth-password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}>
                    <span className="material-symbols-outlined">{showPassword ? "visibility_off" : "visibility"}</span>
                  </button>
                </div>
              </div>

              <label className="auth-check-row"><input type="checkbox" defaultChecked /><span>Ghi nhớ đăng nhập trên thiết bị này</span></label>

              <button className="auth-submit-button" type="submit">Đăng nhập <span className="material-symbols-outlined">arrow_forward</span></button>
            </form>

            <div className="auth-divider"><span>HOẶC TIẾP TỤC VỚI</span></div>
            <div className="auth-social-buttons" style={{ gridTemplateColumns: "1fr" }}>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isGoogleLoading}
                title="Chọn tài khoản Google để đăng nhập"
              >
                <img src="https://cdn-icons-png.flaticon.com/512/281/281764.png" alt="Google" />
                {isGoogleLoading ? "Đang kết nối..." : "Đăng nhập bằng Google"}
              </button>
            </div>
            <p className="auth-switch-prompt">Chưa có tài khoản Football Booking? <Link to="/register">Đăng ký ngay</Link></p>
          </section>
        </div>
      </div>

      {/* Modal Quên mật khẩu - Gửi mã OTP qua Gmail */}
      {showForgotModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1200,
            padding: "1rem",
          }}
          onClick={() => setShowForgotModal(false)}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "1rem",
              width: "100%",
              maxWidth: "440px",
              padding: "1.5rem",
              boxShadow: "0 20px 45px rgba(15, 23, 42, 0.25)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
              <h3 style={{ margin: 0, fontSize: "1.15rem", color: "#0f172a" }}>Quên mật khẩu (OTP Gmail)</h3>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", display: "flex" }}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p style={{ margin: "0 0 1rem", fontSize: "0.875rem", color: "#475569" }}>
              Nhập Gmail đã đăng ký để nhận mã OTP 6 số và đặt lại mật khẩu mới.
            </p>

            <form onSubmit={handleResetPassword} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#334155", marginBottom: "0.35rem" }}>
                  Địa chỉ Gmail
                </label>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <input
                    type="email"
                    placeholder="example@gmail.com"
                    value={forgotForm.email}
                    onChange={(e) => setForgotForm({ ...forgotForm, email: e.target.value })}
                    required
                    style={{
                      flex: 1,
                      padding: "0.65rem 0.8rem",
                      borderRadius: "0.55rem",
                      border: "1px solid #cbd5e1",
                      fontSize: "0.9rem",
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleSendForgotOtp}
                    disabled={forgotOtpSending || forgotOtpCountdown > 0}
                    style={{
                      padding: "0.65rem 0.9rem",
                      borderRadius: "0.55rem",
                      border: "1px solid #059669",
                      background: forgotOtpCountdown > 0 ? "#f1f5f9" : "#ecfdf5",
                      color: forgotOtpCountdown > 0 ? "#64748b" : "#059669",
                      fontWeight: 700,
                      fontSize: "0.82rem",
                      cursor: forgotOtpSending || forgotOtpCountdown > 0 ? "not-allowed" : "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {forgotOtpSending
                      ? "Đang gửi..."
                      : forgotOtpCountdown > 0
                      ? `Gửi lại (${forgotOtpCountdown}s)`
                      : "Gửi mã OTP"}
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#334155", marginBottom: "0.35rem" }}>
                  Mã OTP (6 chữ số)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Nhập mã OTP từ Gmail..."
                  value={forgotForm.otp_code}
                  onChange={(e) => setForgotForm({ ...forgotForm, otp_code: e.target.value })}
                  required
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "0.65rem 0.8rem",
                    borderRadius: "0.55rem",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.9rem",
                    letterSpacing: "0.15em",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#334155", marginBottom: "0.35rem" }}>
                  Mật khẩu mới (tối thiểu 8 ký tự)
                </label>
                <input
                  type="password"
                  placeholder="Nhập mật khẩu mới..."
                  value={forgotForm.new_password}
                  onChange={(e) => setForgotForm({ ...forgotForm, new_password: e.target.value })}
                  required
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "0.65rem 0.8rem",
                    borderRadius: "0.55rem",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.9rem",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "#334155", marginBottom: "0.35rem" }}>
                  Xác nhận mật khẩu mới
                </label>
                <input
                  type="password"
                  placeholder="Nhập lại mật khẩu mới..."
                  value={forgotForm.confirm_password}
                  onChange={(e) => setForgotForm({ ...forgotForm, confirm_password: e.target.value })}
                  required
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "0.65rem 0.8rem",
                    borderRadius: "0.55rem",
                    border: "1px solid #cbd5e1",
                    fontSize: "0.9rem",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem", marginTop: "0.4rem" }}>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  style={{
                    padding: "0.65rem 1rem",
                    borderRadius: "0.55rem",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={forgotSubmitting}
                  style={{
                    padding: "0.65rem 1.2rem",
                    borderRadius: "0.55rem",
                    border: "none",
                    background: "#059669",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: forgotSubmitting ? "not-allowed" : "pointer",
                  }}
                >
                  {forgotSubmitting ? "Đang xử lý..." : "Đặt lại mật khẩu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default Login;