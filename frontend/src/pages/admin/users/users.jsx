import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  getUsers,
  createUser,
  createGuestCustomer,
  updateUser,
  deleteUser,
  toggleUserStatus,
} from "../../../api/usersApi";

import "./users.css";
import { useToast, ToastContainer } from "../../../components/Toast/Toast";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import { hasPermission, getCurrentUser } from "../../../utils/permissionUtils";
import { getLoyaltyTierBadge } from "../../../utils/loyaltyUtils";
import AdminSidebar from "../../../components/AdminSidebar/AdminSidebar";

/* ── Constants ── */
const ROLES = [
  { value: "customer", label: "Người dùng" },
  { value: "field_owner", label: "Chủ sân" },
  { value: "field_manager", label: "Người quản lý sân" },
  { value: "receptionist", label: "Lễ tân" },
  { value: "cashier", label: "Nhân viên thu ngân" },
  { value: "cleaner", label: "Nhân viên dọn dẹp" },
  { value: "service_staff", label: "Nhân viên dịch vụ" },
  { value: "maintenance", label: "Nhân viên bảo trì sân" },
  { value: "admin", label: "Quản trị viên" },
];

/* ── Sub-components ── */
function RoleBadge({ role }) {
  const map = {
    customer: { label: "Người dùng", cls: "role-badge customer" },
    field_owner: { label: "Chủ sân", cls: "role-badge field-owner" },
    field_manager: { label: "Người quản lý sân", cls: "role-badge field-manager" },
    receptionist: { label: "Lễ tân", cls: "role-badge receptionist" },
    cashier: { label: "Nhân viên thu ngân", cls: "role-badge cashier" },
    cleaner: { label: "Nhân viên dọn dẹp", cls: "role-badge cleaner" },
    service_staff: { label: "Nhân viên dịch vụ", cls: "role-badge service-staff" },
    maintenance: { label: "Nhân viên bảo trì sân", cls: "role-badge maintenance" },
    staff: { label: "Nhân viên", cls: "role-badge staff" },
    admin: { label: "Quản trị viên", cls: "role-badge admin" },
  };
  const info = map[role] || map["customer"];
  return <span className={info.cls}>{info.label}</span>;
}

function StatusBadge({ status }) {
  const isActive = status === "active";
  return (
    <span className={`status-indicator ${isActive ? "active" : "locked"}`}>
      <span className={`status-dot ${isActive ? "green" : "red"}`} />
      {isActive ? "Hoạt động" : "Bị khóa"}
    </span>
  );
}

function TopHeader({ searchQuery, onSearchChange, activeTab, onAddNew }) {
  return (
    <header className="top-header">
      <div className="search-box">
        <span className="material-symbols-outlined search-icon">search</span>
        <input
          type="text"
          placeholder={
            activeTab === "guests"
              ? "Tìm kiếm khách vãng lai..."
              : activeTab === "staff"
                ? "Tìm kiếm tài khoản hệ thống..."
                : "Tìm kiếm tài khoản người dùng..."
          }
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="header-actions">
        <div className="icon-group">
          <button className="icon-btn" type="button" title="Thông báo">
            <span className="material-symbols-outlined">notifications</span>
            <span className="notif-dot" />
          </button>
        </div>
      </div>
    </header>
  );
}

function StatsGrid({ stats, isGuestTab }) {
  const memberCards = [
    { label: "TỔNG THÀNH VIÊN", value: stats.total || 0, icon: "groups", tone: "blue", note: "Tài khoản đăng ký" },
    { label: "ĐANG HOẠT ĐỘNG", value: stats.active || 0, icon: "check_circle", tone: "green", note: "Sẵn sàng đăng nhập" },
    { label: "BỊ KHÓA", value: stats.locked || 0, icon: "block", tone: "red", note: "Không thể đăng nhập" },
    { label: "ĐĂNG KÝ MỚI", value: stats.newThisWeek || 0, icon: "trending_up", tone: "mint", note: "Trong 7 ngày gần đây" },
  ];

  const guestCards = [
    { label: "TỔNG KHÁCH VÃNG LAI", value: stats.total || 0, icon: "directions_walk", tone: "blue", note: "Khách không tạo tài khoản" },
    { label: "ĐÃ CÓ ĐƠN ĐẶT", value: stats.withBookings || 0, icon: "event_available", tone: "green", note: "Đã phát sinh đơn đặt sân" },
    { label: "KHÁCH THÂN THIẾT", value: stats.frequent || 0, icon: "workspace_premium", tone: "mint", note: "Từ 2 lượt đặt trở lên" },
    { label: "GHI NHẬN MỚI", value: stats.newThisWeek || 0, icon: "schedule", tone: "red", note: "Trong 7 ngày gần đây" },
  ];

  const cards = isGuestTab ? guestCards : memberCards;

  return (
    <div className="stats-grid">
      {cards.map((card) => (
        <article className={`users-stat-card users-stat-card--${card.tone}`} key={card.label}>
          <div className="users-stat-card__top">
            <span>{card.label}</span>
            <span className="material-symbols-outlined">{card.icon}</span>
          </div>
          <strong>
            {card.value.toLocaleString("vi-VN")}
            <small> {isGuestTab ? "khách" : "tài khoản"}</small>
          </strong>
          <p>
            <span />
            {card.note}
          </p>
        </article>
      ))}
    </div>
  );
}

function UserFilters({
  searchQuery,
  onSearchChange,
  roleFilter,
  setRoleFilter,
  statusFilter,
  setStatusFilter,
  showRoleFilter = true,
}) {
  const staffRoles = ROLES.filter((r) => r.value !== "customer");

  return (
    <section className="users-filter-bar" aria-label="Lọc người dùng">
      <label className="users-filter-search">
        <span className="material-symbols-outlined">search</span>
        <input
          type="search"
          placeholder="Tìm kiếm theo tên, email hoặc số điện thoại..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </label>
      {showRoleFilter && (
        <label className="users-filter-select">
          <span className="material-symbols-outlined">group</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Lọc theo vai trò"
          >
            <option value="">Vai trò: Tất cả</option>
            {staffRoles.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
          <span className="material-symbols-outlined">expand_more</span>
        </label>
      )}
      <label className="users-filter-select">
        <span className="material-symbols-outlined">verified_user</span>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Lọc theo trạng thái"
        >
          <option value="">Trạng thái: Tất cả</option>
          <option value="active">Hoạt động</option>
          <option value="locked">Bị khóa</option>
        </select>
        <span className="material-symbols-outlined">expand_more</span>
      </label>
      <button
        type="button"
        className="users-filter-reset"
        onClick={() => {
          setRoleFilter("");
          setStatusFilter("");
        }}
      >
        Đặt lại
      </button>
    </section>
  );
}

function GuestFilters({ searchQuery, onSearchChange, bookingFilter, setBookingFilter }) {
  return (
    <section className="users-filter-bar" aria-label="Lọc khách vãng lai">
      <label className="users-filter-search">
        <span className="material-symbols-outlined">search</span>
        <input
          type="search"
          placeholder="Tìm kiếm khách vãng lai theo tên, số điện thoại, email..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </label>
      <label className="users-filter-select">
        <span className="material-symbols-outlined">event_available</span>
        <select
          value={bookingFilter}
          onChange={(e) => setBookingFilter(e.target.value)}
          aria-label="Lọc theo lượt đặt"
        >
          <option value="">Lượt đặt: Tất cả</option>
          <option value="has_bookings">Đã từng đặt sân (≥ 1 đơn)</option>
          <option value="frequent">Khách quen (≥ 2 đơn)</option>
          <option value="no_bookings">Chưa phát sinh đơn</option>
        </select>
        <span className="material-symbols-outlined">expand_more</span>
      </label>
      <button
        type="button"
        className="users-filter-reset"
        onClick={() => {
          onSearchChange("");
          setBookingFilter("");
        }}
      >
        Đặt lại
      </button>
    </section>
  );
}

function UserRow({ user, onEdit, onDelete, onToggleStatus }) {
  const loyaltyTier =
    user.role === "customer"
      ? getLoyaltyTierBadge(user.lifetime_points || 0, user.loyalty_tier)
      : null;

  return (
    <tr className={!user.is_active && user.status === "locked" ? "row-locked" : ""}>
      <td className="users-name-cell">
        <div className="user-identity">
          <span className={`user-initial ${user.status === "locked" ? "locked" : ""}`}>
            {(user.name || "?").trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <strong>{user.name}</strong>
            {loyaltyTier && (
              <div style={{ marginTop: "3px" }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "3px",
                    padding: "2px 8px",
                    borderRadius: "999px",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    background: loyaltyTier.bg,
                    color: loyaltyTier.color,
                    border: `1px solid ${loyaltyTier.border}`,
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: "13px" }}>{loyaltyTier.icon}</span>
                  {loyaltyTier.name}
                </span>
              </div>
            )}
            <small>ID #{String(user.id || "").substring(0, 8).toUpperCase()}</small>
          </div>
        </div>
      </td>
      <td>{user.email || "—"}</td>
      <td>{user.phone || "—"}</td>

      <td>
        <RoleBadge role={user.role} />
      </td>

      <td>
        <StatusBadge status={user.status} />
      </td>

      <td className="action-cell">
        <div className="row-actions">
          {hasPermission("users_edit") && (
            <>
              <button className="action-btn edit" title="Chỉnh sửa" onClick={() => onEdit(user)}>
                <span className="material-symbols-outlined">edit</span>
              </button>

              {user.status === "active" ? (
                <button
                  className="action-btn block"
                  title="Khóa tài khoản"
                  onClick={() => onToggleStatus(user)}
                >
                  <span className="material-symbols-outlined">lock</span>
                </button>
              ) : (
                <button
                  className="action-btn enable"
                  title="Mở khóa tài khoản"
                  onClick={() => onToggleStatus(user)}
                >
                  <span className="material-symbols-outlined">lock_open</span>
                </button>
              )}
            </>
          )}

          {hasPermission("users_delete") && (
            <button className="action-btn delete" title="Xóa" onClick={() => onDelete(user.id)}>
              <span className="material-symbols-outlined">delete</span>
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

function UsersTable({ users, onEdit, onDelete, onToggleStatus }) {
  if (users.length === 0) {
    return (
      <div className="table-card empty-state">
        <span className="material-symbols-outlined">person_search</span>
        <p>Không tìm thấy tài khoản người dùng nào.</p>
      </div>
    );
  }

  return (
    <div className="table-card">
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Họ và tên</th>
              <th>Email</th>
              <th>Số điện thoại</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th className="right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <UserRow
                key={u.id}
                user={u}
                onEdit={onEdit}
                onDelete={onDelete}
                onToggleStatus={onToggleStatus}
              />
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <p>Hiển thị {users.length} tài khoản thành viên</p>
      </div>
    </div>
  );
}

function GuestRow({ guest, onEdit, onDelete }) {
  return (
    <tr>
      <td className="users-name-cell">
        <div className="user-identity">
          <span
            className="user-initial"
            style={{ background: "#dbeafe", color: "#1d4ed8", fontWeight: 700 }}
          >
            {(guest.name || "K").trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <strong>{guest.name || "Khách vãng lai"}</strong>
              <span className="guest-badge">Vãng lai</span>
            </div>
            <small>ID #{String(guest.id || "").substring(0, 8).toUpperCase()}</small>
          </div>
        </div>
      </td>
      <td>{guest.email || "—"}</td>
      <td>
        <strong style={{ color: "#0f172a" }}>{guest.phone || "—"}</strong>
      </td>
      <td>
        <span className="booking-count-badge">
          <span className="material-symbols-outlined" style={{ fontSize: "0.95rem" }}>
            event_available
          </span>
          {guest.booking_count || 0} lượt đặt
        </span>
      </td>
      <td>
        <span style={{ fontSize: "0.8125rem", color: "#64748b" }}>
          {guest.created_at ? new Date(guest.created_at).toLocaleDateString("vi-VN") : "—"}
        </span>
      </td>
      <td className="action-cell">
        <div className="row-actions">
          <Link
            to={`/admin/bookings?search=${guest.phone || ""}`}
            className="action-btn"
            title="Xem các đơn đặt của khách này"
            style={{ color: "#0284c7" }}
          >
            <span className="material-symbols-outlined">receipt_long</span>
          </Link>
          {hasPermission("users_edit") && (
            <button
              className="action-btn edit"
              title="Chỉnh sửa thông tin"
              onClick={() => onEdit(guest)}
            >
              <span className="material-symbols-outlined">edit</span>
            </button>
          )}
          {hasPermission("users_delete") && (
            <button
              className="action-btn delete"
              title="Xóa khách vãng lai"
              onClick={() => onDelete(guest.id)}
            >
              <span className="material-symbols-outlined">delete</span>
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

function GuestsTable({ guests, onEdit, onDelete }) {
  if (guests.length === 0) {
    return (
      <div className="table-card empty-state">
        <span className="material-symbols-outlined">person_off</span>
        <p>Không tìm thấy khách vãng lai nào.</p>
      </div>
    );
  }

  return (
    <div className="table-card">
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Khách hàng</th>
              <th>Email</th>
              <th>Số điện thoại</th>
              <th>Lượt đặt sân</th>
              <th>Ngày ghi nhận</th>
              <th className="right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {guests.map((g) => (
              <GuestRow key={g.id} guest={g} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <p>Hiển thị {guests.length} khách vãng lai</p>
      </div>
    </div>
  );
}

function TipCard({ isGuestTab }) {
  return (
    <div className="tip-card">
      <div className="tip-icon-wrap">
        <span className="material-symbols-outlined">lightbulb</span>
      </div>
      <div>
        <h4>{isGuestTab ? "Mẹo quản lý khách vãng lai" : "Mẹo quản lý người dùng"}</h4>
        <p>
          {isGuestTab
            ? "Khách vãng lai được tự động lưu lại khi họ đặt sân trực tiếp tại quầy hoặc tự đặt trên web không cần mật khẩu. Bạn có thể nhấn vào biểu tượng hóa đơn để xem lại toàn bộ lịch sử thi đấu của số điện thoại đó."
            : "Bạn có thể khóa tài khoản thay vì xóa hẳn để giữ lại lịch sử đặt sân. Tài khoản bị khóa sẽ không thể đăng nhập cho đến khi được mở lại. Sử dụng bộ lọc vai trò để quản lý từng nhóm người dùng hiệu quả hơn."}
        </p>
      </div>
    </div>
  );
}

/* ── Add User Modal (Tài khoản người dùng / hệ thống) ── */
function AddUserModal({ users, defaultRole = "customer", onClose, onSuccess, showToast }) {
  const currentUser = getCurrentUser();
  const availableRoles = currentUser?.role === "admin"
    ? ROLES
    : ROLES.filter((r) => r.value !== "admin");

  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState(defaultRole);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const normalizePhone = (raw) => {
    let cleaned = String(raw || "").replace(/[\s.\-()]/g, "");
    if (cleaned.startsWith("+84")) {
      cleaned = "0" + cleaned.slice(3);
    }
    return cleaned;
  };

  const clearError = (field) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validateForm = () => {
    const nextErrors = {};
    const trimmedName = fullname.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const cleanPhone = normalizePhone(phone);

    if (!trimmedName) {
      nextErrors.fullname = "Vui lòng nhập họ và tên";
    } else if (trimmedName.length < 2 || trimmedName.length > 100) {
      nextErrors.fullname = "Họ và tên phải từ 2 đến 100 ký tự";
    } else if (/^[\d\W_]+$/.test(trimmedName)) {
      nextErrors.fullname = "Họ và tên không hợp lệ";
    }

    if (trimmedEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        nextErrors.email = "Email không đúng định dạng (VD: example@gmail.com)";
      } else if (users.some((u) => (u.email || "").trim().toLowerCase() === trimmedEmail)) {
        nextErrors.email = "Email này đã tồn tại trong hệ thống";
      }
    }

    if (!cleanPhone) {
      nextErrors.phone = "Vui lòng nhập số điện thoại";
    } else if (!/^0[35789][0-9]{8}$/.test(cleanPhone)) {
      nextErrors.phone = "Số điện thoại phải gồm 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09";
    } else if (users.some((u) => normalizePhone(u.phone) === cleanPhone)) {
      nextErrors.phone = "Số điện thoại này đã được sử dụng";
    }

    if (!password) {
      nextErrors.password = "Vui lòng nhập mật khẩu";
    } else if (!password.trim() || password.length < 8) {
      nextErrors.password = "Mật khẩu phải có tối thiểu 8 ký tự";
    }

    if (!availableRoles.some((r) => r.value === role)) {
      nextErrors.role = "Vui lòng chọn vai trò hợp lệ";
    }

    setErrors(nextErrors);
    return {
      isValid: Object.keys(nextErrors).length === 0,
      payload: {
        fullname: trimmedName,
        email: trimmedEmail,
        phone: cleanPhone,
        password,
        role,
      },
    };
  };

  const handleSubmit = async () => {
    const { isValid, payload } = validateForm();
    if (!isValid) {
      showToast("Vui lòng kiểm tra lại các trường thông tin bị lỗi", "warning");
      return;
    }

    try {
      setLoading(true);
      await createUser(payload);
      showToast("Thêm tài khoản thành công", "success");
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.error || "Lỗi khi thêm người dùng";
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const errorTextStyle = {
    color: "#dc2626",
    fontSize: "0.76rem",
    marginTop: "4px",
    display: "block",
    fontWeight: 500,
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h3>{defaultRole === "customer" ? "Thêm tài khoản người dùng" : "Thêm tài khoản hệ thống"}</h3>
          <button className="modal-close" onClick={onClose}>
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <div className="form-group full">
              <label className="form-label">
                Họ và tên <span className="required">*</span>
              </label>
              <input
                className="form-input"
                type="text"
                placeholder="VD: Nguyễn Văn A"
                value={fullname}
                maxLength={100}
                style={errors.fullname ? { borderColor: "#ef4444" } : undefined}
                onChange={(e) => {
                  setFullname(e.target.value);
                  clearError("fullname");
                }}
              />
              {errors.fullname && <span style={errorTextStyle}>{errors.fullname}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                className="form-input"
                type="email"
                placeholder="VD: nguyenvana@gmail.com"
                value={email}
                style={errors.email ? { borderColor: "#ef4444" } : undefined}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearError("email");
                }}
              />
              {errors.email && <span style={errorTextStyle}>{errors.email}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Số điện thoại <span className="required">*</span>
              </label>
              <input
                className="form-input"
                type="text"
                placeholder="VD: 0912345678"
                value={phone}
                maxLength={15}
                style={errors.phone ? { borderColor: "#ef4444" } : undefined}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearError("phone");
                }}
              />
              {errors.phone && <span style={errorTextStyle}>{errors.phone}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Mật khẩu <span className="required">*</span>
              </label>
              <div style={{ position: "relative" }}>
                <input
                  className="form-input"
                  type={showPassword ? "text" : "password"}
                  placeholder="Ít nhất 8 ký tự"
                  value={password}
                  style={{
                    paddingRight: "38px",
                    ...(errors.password ? { borderColor: "#ef4444" } : {}),
                  }}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearError("password");
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#64748b",
                    display: "flex",
                    alignItems: "center",
                    padding: 0,
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: "18px" }}>
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
              {errors.password && <span style={errorTextStyle}>{errors.password}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">
                Vai trò <span className="required">*</span>
              </label>
              <div className="select-wrap">
                <select
                  className="form-input"
                  value={role}
                  style={errors.role ? { borderColor: "#ef4444" } : undefined}
                  onChange={(e) => {
                    setRole(e.target.value);
                    clearError("role");
                  }}
                >
                  {availableRoles.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <span className="material-symbols-outlined select-icon">expand_more</span>
              </div>
              {errors.role && <span style={errorTextStyle}>{errors.role}</span>}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>
            Hủy bỏ
          </button>
          <button className="btn-confirm" onClick={handleSubmit} disabled={loading}>
            {loading ? "Đang thêm..." : "Thêm tài khoản"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Add Guest Modal (Khách vãng lai không cần mật khẩu) ── */
function AddGuestModal({ onClose, onSuccess, showToast }) {
  const [fullname, setFullname] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!phone.trim()) {
      showToast("Vui lòng nhập số điện thoại khách vãng lai", "warning");
      return;
    }

    try {
      setLoading(true);
      await createGuestCustomer({
        fullname: fullname.trim() || "Khách vãng lai",
        phone: phone.trim(),
        email: email.trim(),
      });
      showToast("Thêm khách vãng lai thành công", "success");
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.error || "Lỗi khi thêm khách vãng lai";
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h3>Thêm khách vãng lai</h3>
          <button className="modal-close" onClick={onClose}>
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="modal-body">
          <p
            style={{
              fontSize: "0.825rem",
              color: "#64748b",
              marginBottom: "16px",
              lineHeight: 1.5,
            }}
          >
            Hồ sơ khách vãng lai giúp bạn quản lý SĐT, họ tên của khách đặt qua điện thoại hoặc khách đá vãng lai tại sân mà không cần cấp tài khoản đăng nhập.
          </p>
          <div className="form-grid">
            <div className="form-group full">
              <label className="form-label">Tên khách / Tên đội bóng</label>
              <input
                className="form-input"
                type="text"
                placeholder="VD: Anh Tuấn (FC Barcelona)"
                value={fullname}
                onChange={(e) => setFullname(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Số điện thoại <span className="required">*</span>
              </label>
              <input
                className="form-input"
                type="text"
                placeholder="VD: 0912345678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email liên hệ (tùy chọn)</label>
              <input
                className="form-input"
                type="email"
                placeholder="VD: anh.tuan@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>
            Hủy bỏ
          </button>
          <button
            className="btn-confirm"
            onClick={handleSubmit}
            disabled={loading}
            style={{ background: "#0284c7" }}
          >
            {loading ? "Đang lưu..." : "Lưu khách vãng lai"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Edit User / Guest Modal ── */
function EditUserModal({ user, onClose, onSuccess, showToast }) {
  const isGuest = user.is_guest;
  const [fullname, setFullname] = useState(user.name || "");
  const [email, setEmail] = useState(user.email || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [role, setRole] = useState(user.role || "customer");
  const [isActive, setIsActive] = useState(user.status === "active");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!phone) {
      showToast("Số điện thoại không được để trống", "warning");
      return;
    }

    try {
      setLoading(true);
      const payload = isGuest
        ? { fullname, email, phone }
        : { fullname, email, phone, role, is_active: isActive };

      await updateUser(user.id, payload);
      showToast("Cập nhật thành công", "success");
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.error || "Lỗi khi cập nhật";
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h3>{isGuest ? "Sửa thông tin khách vãng lai" : "Chỉnh sửa tài khoản"}</h3>
          <button className="modal-close" onClick={onClose}>
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="modal-body">
          <div className="form-grid">
            <div className="form-group full">
              <label className="form-label">Họ và tên</label>
              <input
                className="form-input"
                type="text"
                value={fullname}
                onChange={(e) => setFullname(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                className="form-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Số điện thoại</label>
              <input
                className="form-input"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            {!isGuest && (
              <>
                <div className="form-group">
                  <label className="form-label">Vai trò</label>
                  <div className="select-wrap">
                    <select
                      className="form-input"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                    >
                      {ROLES.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined select-icon">expand_more</span>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Trạng thái</label>
                  <div className="toggle-wrap">
                    <button
                      type="button"
                      className={`toggle-btn ${isActive ? "active" : "locked"}`}
                      onClick={() => setIsActive(!isActive)}
                    >
                      <span className="material-symbols-outlined">
                        {isActive ? "lock_open" : "lock"}
                      </span>
                      {isActive ? "Đang hoạt động" : "Đang bị khóa"}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>
            Hủy bỏ
          </button>
          <button className="btn-confirm" onClick={handleSubmit} disabled={loading}>
            {loading ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Main Users Component ── */
export default function Users() {
  const location = useLocation();
  const navigate = useNavigate();

  const [allUsers, setAllUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [bookingFilter, setBookingFilter] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddGuestModal, setShowAddGuestModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const { toasts, removeToast, toast } = useToast();

  // Xác định Tab đang active (customers | staff | guests) từ URL query
  const resolveTab = (search) => {
    const t = new URLSearchParams(search).get("tab");
    if (t === "guests") return "guests";
    if (t === "staff") return "staff";
    return "customers";
  };

  const [activeTab, setActiveTab] = useState(() => resolveTab(location.search));

  useEffect(() => {
    setActiveTab(resolveTab(location.search));
  }, [location.search]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchQuery("");
    setRoleFilter("");
    setStatusFilter("");
    if (tab === "guests") {
      navigate("/admin/users?tab=guests");
    } else if (tab === "staff") {
      navigate("/admin/users?tab=staff");
    } else {
      navigate("/admin/users");
    }
  };

  const loadUsers = () => {
    getUsers()
      .then((res) => {
        setAllUsers(res.data || []);
      })
      .catch((err) => console.error(err));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Tách 3 tập dữ liệu riêng biệt: Tài khoản người dùng | Tài khoản hệ thống | Khách vãng lai
  const customerAccounts = allUsers.filter((u) => !u.is_guest && u.role === "customer");
  const staffAccounts = allUsers.filter((u) => !u.is_guest && u.role !== "customer");
  const guestCustomers = allUsers.filter((u) => u.is_guest);

  // Tính thống kê
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const buildAccountStats = (list) => ({
    total: list.length,
    active: list.filter((u) => u.status === "active").length,
    locked: list.filter((u) => u.status === "locked").length,
    newThisWeek: list.filter((u) => u.created_at && new Date(u.created_at) >= weekAgo).length,
  });

  const customerStats = buildAccountStats(customerAccounts);
  const staffStats = buildAccountStats(staffAccounts);

  const guestStats = {
    total: guestCustomers.length,
    withBookings: guestCustomers.filter((u) => (u.booking_count || 0) > 0).length,
    frequent: guestCustomers.filter((u) => (u.booking_count || 0) >= 2).length,
    newThisWeek: guestCustomers.filter(
      (u) => u.created_at && new Date(u.created_at) >= weekAgo
    ).length,
  };

  // Lọc dữ liệu hiển thị theo tab
  const activeAccountSource = activeTab === "staff" ? staffAccounts : customerAccounts;
  const filteredAccounts = activeAccountSource.filter((u) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (u.name || "").toLowerCase().includes(q);
      const matchEmail = (u.email || "").toLowerCase().includes(q);
      const matchPhone = (u.phone || "").toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchPhone) return false;
    }
    if (activeTab === "staff" && roleFilter && u.role !== roleFilter) return false;
    if (statusFilter && u.status !== statusFilter) return false;
    return true;
  });

  const filteredGuests = guestCustomers.filter((u) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (u.name || "").toLowerCase().includes(q);
      const matchEmail = (u.email || "").toLowerCase().includes(q);
      const matchPhone = (u.phone || "").toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchPhone) return false;
    }
    if (bookingFilter === "has_bookings" && (u.booking_count || 0) < 1) return false;
    if (bookingFilter === "frequent" && (u.booking_count || 0) < 2) return false;
    if (bookingFilter === "no_bookings" && (u.booking_count || 0) > 0) return false;
    return true;
  });

  const handleExportCSV = () => {
    const isGuest = activeTab === "guests";
    const dataToExport = isGuest ? filteredGuests : filteredAccounts;

    if (!dataToExport || dataToExport.length === 0) {
      toast.warning("Không có dữ liệu người dùng để xuất");
      return;
    }

    if (isGuest) {
      const headers = [
        "Mã khách",
        "Họ và tên",
        "Số điện thoại",
        "Email",
        "Số lượt đặt sân",
        "Lần đặt gần nhất",
        "Ngày tạo",
      ];
      const rows = dataToExport.map((g) => [
        `"${g.id}"`,
        `"${(g.name || "").replace(/"/g, '""')}"`,
        `"${g.phone || ""}"`,
        `"${g.email || ""}"`,
        g.booking_count || 0,
        g.last_booking ? new Date(g.last_booking).toLocaleDateString("vi-VN") : "",
        g.created_at ? new Date(g.created_at).toLocaleDateString("vi-VN") : "",
      ]);

      const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((row) => row.join(","))].join("\r\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Danh_Sach_Khach_Vang_Lai_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("Xuất danh sách khách vãng lai thành công!");
    } else {
      const headers = [
        "Mã người dùng",
        "Họ và tên",
        "Hạng thành viên",
        "Điểm khả dụng",
        "Email",
        "Số điện thoại",
        "Vai trò",
        "Trạng thái",
        "Ngày tham gia",
      ];
      const rows = dataToExport.map((u) => {
        const roleObj = ROLES.find((r) => r.value === u.role);
        const tierName =
          u.role === "customer"
            ? getLoyaltyTierBadge(u.lifetime_points || 0, u.loyalty_tier).name
            : "";
        return [
          `"${u.id}"`,
          `"${(u.name || "").replace(/"/g, '""')}"`,
          `"${tierName}"`,
          `"${u.role === "customer" ? u.loyalty_points ?? 0 : ""}"`,
          `"${u.email || ""}"`,
          `"${u.phone || ""}"`,
          `"${roleObj?.label || u.role || ""}"`,
          `"${u.status === "active" ? "Hoạt động" : "Đã khóa"}"`,
          u.created_at ? new Date(u.created_at).toLocaleDateString("vi-VN") : "",
        ];
      });

      const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((row) => row.join(","))].join("\r\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Danh_Sach_Nguoi_Dung_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("Xuất danh sách người dùng thành công!");
    }
  };

  const [confirmConfig, setConfirmConfig] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Xác nhận",
    cancelText: "Hủy bỏ",
    type: "danger",
    onConfirm: () => {},
  });

  const handleDelete = (id) => {
    const isGuest = guestCustomers.some((g) => g.id === id);
    const targetLabel = isGuest ? "khách vãng lai này" : "người dùng này";
    setConfirmConfig({
      isOpen: true,
      title: "Xác nhận xóa tài khoản",
      message: `Bạn có chắc chắn muốn xóa ${targetLabel} không? Hành động này không thể hoàn tác.`,
      confirmText: "Xóa tài khoản",
      cancelText: "Hủy bỏ",
      type: "danger",
      onConfirm: async () => {
        try {
          await deleteUser(id);
          toast.success("Xóa thành công");
          loadUsers();
        } catch {
          toast.error("Lỗi khi xóa");
        }
      },
    });
  };

  const handleToggleStatus = (user) => {
    const action = user.status === "active" ? "khóa" : "mở khóa";
    setConfirmConfig({
      isOpen: true,
      title: `Xác nhận ${action} tài khoản`,
      message: `Bạn có chắc chắn muốn ${action} tài khoản "${user.name}" không?`,
      confirmText: action === "khóa" ? "Khóa tài khoản" : "Mở khóa",
      cancelText: "Hủy bỏ",
      type: action === "khóa" ? "danger" : "primary",
      onConfirm: async () => {
        try {
          await toggleUserStatus(user.id);
          toast.success(`Đã ${action} tài khoản thành công!`);
          loadUsers();
        } catch {
          toast.error(`Lỗi khi ${action} tài khoản`);
        }
      },
    });
  };

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <AdminSidebar />
      <TopHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeTab={activeTab}
        onAddNew={() => {
          if (activeTab === "guests") {
            setShowAddGuestModal(true);
          } else {
            setShowAddModal(true);
          }
        }}
      />

      <main className="main-content users-admin-main">
        <div className="content-inner">
          {/* Page Header */}
          <div className="page-header">
            <div>
              <span className="users-page-eyebrow">
                VẬN HÀNH CƠ SỞ <span>›</span>{" "}
                {activeTab === "guests"
                  ? "KHÁCH VÃNG LAI & ĐẶT SÂN"
                  : activeTab === "staff"
                    ? "TÀI KHOẢN HỆ THỐNG & NHÂN SỰ"
                    : "TÀI KHOẢN NGƯỜI DÙNG"}
              </span>
              <h2>
                {activeTab === "guests"
                  ? "Quản lý khách vãng lai"
                  : activeTab === "staff"
                    ? "Quản lý tài khoản hệ thống"
                    : "Quản lý tài khoản người dùng"}
              </h2>
              <p>
                {activeTab === "guests"
                  ? "Danh sách khách đặt sân tại quầy hoặc qua website không đăng ký tài khoản."
                  : activeTab === "staff"
                    ? "Quản lý tài khoản nhân sự, chủ sân, quản lý và phân quyền vận hành hệ thống."
                    : "Quản lý tài khoản khách hàng đăng ký, hạng thành viên và trạng thái hoạt động."}
              </p>
            </div>
            <div className="header-controls">
              <button
                type="button"
                className="btn-export"
                onClick={handleExportCSV}
                title="Xuất file CSV / Excel"
              >
                <span className="material-symbols-outlined">download</span>
                Xuất CSV
              </button>
              {hasPermission("users_create") && (
                activeTab === "guests" ? (
                  <button
                    className="btn-add-guest"
                    onClick={() => setShowAddGuestModal(true)}
                  >
                    <span className="material-symbols-outlined">person_add</span>
                    Thêm khách vãng lai
                  </button>
                ) : (
                  <button className="btn-add-user" onClick={() => setShowAddModal(true)}>
                    <span className="material-symbols-outlined">person_add</span>
                    {activeTab === "staff" ? "Thêm tài khoản hệ thống" : "Thêm người dùng"}
                  </button>
                )
              )}
            </div>
          </div>

          {/* ── Mode Tabs: Tài khoản người dùng | Tài khoản hệ thống | Khách vãng lai ── */}
          <div className="users-mode-tabs">
            <button
              type="button"
              className={`users-mode-tab ${activeTab === "customers" ? "active" : ""}`}
              onClick={() => handleTabChange("customers")}
            >
              <span className="material-symbols-outlined">person</span>
              Tài khoản người dùng
              <span className="tab-badge">{customerAccounts.length}</span>
            </button>
            <button
              type="button"
              className={`users-mode-tab ${activeTab === "staff" ? "active" : ""}`}
              onClick={() => handleTabChange("staff")}
            >
              <span className="material-symbols-outlined">admin_panel_settings</span>
              Tài khoản hệ thống
              <span className="tab-badge">{staffAccounts.length}</span>
            </button>
            <button
              type="button"
              className={`users-mode-tab ${activeTab === "guests" ? "active" : ""}`}
              onClick={() => handleTabChange("guests")}
            >
              <span className="material-symbols-outlined">directions_walk</span>
              Khách vãng lai (Không tài khoản)
              <span className="tab-badge">{guestCustomers.length}</span>
            </button>
          </div>

          {/* Stats Grid */}
          <StatsGrid
            stats={
              activeTab === "guests"
                ? guestStats
                : activeTab === "staff"
                  ? staffStats
                  : customerStats
            }
            isGuestTab={activeTab === "guests"}
          />

          {/* Filters & Tables based on Active Tab */}
          {activeTab === "guests" ? (
            <>
              <GuestFilters
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                bookingFilter={bookingFilter}
                setBookingFilter={setBookingFilter}
              />
              <GuestsTable
                guests={filteredGuests}
                onEdit={setEditingUser}
                onDelete={handleDelete}
              />
            </>
          ) : (
            <>
              <UserFilters
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                roleFilter={roleFilter}
                setRoleFilter={setRoleFilter}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                showRoleFilter={activeTab === "staff"}
              />
              <UsersTable
                users={filteredAccounts}
                onEdit={setEditingUser}
                onDelete={handleDelete}
                onToggleStatus={handleToggleStatus}
              />
            </>
          )}

          {/* Tip */}
          <TipCard isGuestTab={activeTab === "guests"} />
        </div>
      </main>

      {/* Modals */}
      {showAddModal && (
        <AddUserModal
          users={allUsers}
          defaultRole={activeTab === "staff" ? "field_manager" : "customer"}
          onClose={() => setShowAddModal(false)}
          onSuccess={loadUsers}
          showToast={(msg, type) => toast[type || "info"](msg)}
        />
      )}
      {showAddGuestModal && (
        <AddGuestModal
          onClose={() => setShowAddGuestModal(false)}
          onSuccess={loadUsers}
          showToast={(msg, type) => toast[type || "info"](msg)}
        />
      )}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSuccess={loadUsers}
          showToast={(msg, type) => toast[type || "info"](msg)}
        />
      )}

      {/* MODAL XÁC NHẬN IN-SCREEN */}
      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        confirmText={confirmConfig.confirmText}
        cancelText={confirmConfig.cancelText}
        type={confirmConfig.type}
        onConfirm={confirmConfig.onConfirm}
        onClose={() => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </>
  );
}