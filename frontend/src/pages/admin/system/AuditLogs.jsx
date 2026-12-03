import React, { useCallback, useEffect, useState } from "react";
import AdminSidebar from "../../../components/AdminSidebar/AdminSidebar";
import { useToast, ToastContainer } from "../../../components/Toast/Toast";

function TopHeader({ searchQuery, onSearchChange, onRefresh }) {
  return (
    <header className="top-header">
      <div className="search-wrapper">
        <div className="search-box">
          <span className="material-symbols-outlined search-icon">search</span>
          <input
            type="text"
            placeholder="Tìm theo tên, đối tượng, mô tả, IP..."
            value={searchQuery || ""}
            onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
          />
        </div>
      </div>
      <div className="header-actions">
        <button className="icon-btn" type="button" title="Làm mới nhật ký" onClick={onRefresh}>
          <span className="material-symbols-outlined">refresh</span>
        </button>
      </div>
    </header>
  );
}
import { getAuditLogs, cleanupAuditLogs } from "../../../api/systemApi";
import "../dashboard/dashboard.css";
import "../users/users.css";
import "./SystemPages.css";

const MODULE_LABELS = {
  all: "Tất cả phân hệ",
  auth: "Xác thực & OTP",
  booking: "Đặt sân & Giải đấu",
  payment: "Thanh toán & Doanh thu",
  field: "Sân bóng",
  timeslot: "Khung giờ",
  service: "Dịch vụ",
  voucher: "Voucher",
  facility: "Vệ sinh & Bảo trì",
  user: "Người dùng & Quyền",
  settings: "Cài đặt hệ thống",
  review: "Đánh giá",
  system: "Hệ thống",
};

const ACTION_LABELS = {
  all: "Tất cả hành động",
  LOGIN: "Đăng nhập",
  REGISTER: "Đăng ký",
  CREATE: "Tạo mới",
  UPDATE: "Cập nhật",
  DELETE: "Xóa",
  CANCEL: "Hủy",
  APPROVE: "Duyệt / Xác nhận",
  REJECT: "Từ chối",
  RESET_PASSWORD: "Đặt lại MK",
  RESET: "Khôi phục",
  EXPORT: "Xuất dữ liệu",
};

const ROLE_LABELS = {
  admin: "Quản trị viên",
  field_owner: "Chủ sân",
  field_manager: "Quản lý sân",
  receptionist: "Lễ tân",
  cashier: "Thu ngân",
  cleaner: "Vệ sinh",
  service_staff: "Nhân viên DV",
  maintenance: "Kỹ thuật",
  customer: "Khách hàng",
  guest: "Khách / Hệ thống",
  system: "Hệ thống",
};

export default function AuditLogs() {
  const { toasts, removeToast, toast } = useToast();
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    total_all: 0,
    today_count: 0,
    admin_count: 0,
    booking_payment_count: 0,
    failed_count: 0,
  });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedLog, setSelectedLog] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        page_size: 20,
      };
      if (moduleFilter !== "all") params.module = moduleFilter;
      if (actionFilter !== "all") params.action = actionFilter;
      if (statusFilter !== "all") params.status = statusFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;

      const res = await getAuditLogs(params);
      setLogs(res.data?.logs || []);
      setStats(res.data?.stats || {});
      setTotal(res.data?.total || 0);
      setTotalPages(res.data?.total_pages || 1);
    } catch (err) {
      toast.error(err.response?.data?.error || "Không thể tải nhật ký hệ thống");
    } finally {
      setLoading(false);
    }
  }, [page, moduleFilter, actionFilter, statusFilter, searchQuery, dateFrom, dateTo]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const formatTimeParts = (iso) => {
    if (!iso) return { time: "", date: "" };
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return { time: iso, date: "" };
    return {
      time: d.toLocaleTimeString("vi-VN", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      date: d.toLocaleDateString("vi-VN", { year: "numeric", month: "2-digit", day: "2-digit" }),
    };
  };

  const formatTime = (iso) => {
    const { time, date } = formatTimeParts(iso);
    return date ? `${time} ${date}` : time;
  };

  const handleExportCSV = () => {
    if (!logs.length) {
      toast.warning("Không có dữ liệu nhật ký để xuất CSV");
      return;
    }
    const headers = ["Thời gian", "Người thực hiện", "Vai trò", "Phân hệ", "Hành động", "Đối tượng", "Mô tả", "IP", "Trạng thái"];
    const rows = logs.map((l) => [
      formatTime(l.created_at),
      l.actor_name,
      ROLE_LABELS[l.actor_role] || l.actor_role,
      MODULE_LABELS[l.module] || l.module,
      ACTION_LABELS[l.action] || l.action,
      l.target_label || l.target_id || "",
      l.description || "",
      l.ip_address || "",
      l.status === "failed" ? "Thất bại" : "Thành công",
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Nhat_Ky_He_Thong_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Đã xuất tệp CSV nhật ký!");
  };

  const handleCleanup = async () => {
    if (!window.confirm("Xóa các bản ghi nhật ký cũ hơn 90 ngày?")) return;
    try {
      const res = await cleanupAuditLogs(90);
      toast.success(res.data?.message || "Đã dọn dẹp nhật ký cũ!");
      fetchLogs();
    } catch (err) {
      toast.error(err.response?.data?.error || "Dọn nhật ký thất bại!");
    }
  };

  return (
    <>
      <AdminSidebar />
      <TopHeader
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(1);
        }}
        onRefresh={fetchLogs}
      />
      <main className="main-content admin-dashboard-main users-admin-main">
        <ToastContainer toasts={toasts} onRemove={removeToast} />
        <div className="content-area">
          <div className="page-heading">
            <div className="page-heading-copy">
              <span className="dashboard-eyebrow">
                HỆ THỐNG <span>›</span> NHẬT KÝ HOẠT ĐỘNG
              </span>
              <h2>Nhật ký Tương tác Hệ thống (Audit Log)</h2>
              <p>Theo dõi toàn bộ thao tác đăng nhập, đặt sân, thanh toán, cài đặt và thay đổi dữ liệu theo thời gian thực.</p>
            </div>
            <div className="dashboard-heading-actions">
              <button type="button" className="btn-export" onClick={handleExportCSV}>
                <span className="material-symbols-outlined">download</span>
                Xuất CSV
              </button>
              <button type="button" className="btn-add-user" style={{ background: "#475569" }} onClick={handleCleanup}>
                <span className="material-symbols-outlined">delete_sweep</span>
                Dọn log &gt; 90 ngày
              </button>
            </div>
          </div>

          <div className="stats-grid">
            <article className="users-stat-card users-stat-card--blue">
              <div className="users-stat-card__top">
                <span>HOẠT ĐỘNG HÔM NAY</span>
                <span className="material-symbols-outlined">history</span>
              </div>
              <strong>
                {(stats.today_count || 0).toLocaleString("vi-VN")}
                <small> lượt</small>
              </strong>
              <p><span />Tổng tương tác trong ngày</p>
            </article>
            <article className="users-stat-card users-stat-card--mint">
              <div className="users-stat-card__top">
                <span>THAO TÁC QUẢN TRỊ</span>
                <span className="material-symbols-outlined">admin_panel_settings</span>
              </div>
              <strong>
                {(stats.admin_count || 0).toLocaleString("vi-VN")}
                <small> lượt</small>
              </strong>
              <p><span />Admin &amp; Nhân viên vận hành</p>
            </article>
            <article className="users-stat-card users-stat-card--green">
              <div className="users-stat-card__top">
                <span>ĐẶT SÂN &amp; THANH TOÁN</span>
                <span className="material-symbols-outlined">payments</span>
              </div>
              <strong>
                {(stats.booking_payment_count || 0).toLocaleString("vi-VN")}
                <small> lượt</small>
              </strong>
              <p><span />Giao dịch &amp; lịch sân phát sinh</p>
            </article>
            <article className="users-stat-card users-stat-card--red">
              <div className="users-stat-card__top">
                <span>CẢNH BÁO / THẤT BẠI</span>
                <span className="material-symbols-outlined">warning</span>
              </div>
              <strong>
                {(stats.failed_count || 0).toLocaleString("vi-VN")}
                <small> lượt</small>
              </strong>
              <p><span />Đăng nhập sai hoặc lỗi API</p>
            </article>
          </div>

          <div className="bookings-card" style={{ padding: "20px 22px" }}>
            <section className="logs-filter-grid" aria-label="Bộ lọc nhật ký">
              <label className="users-filter-select">
                <span className="material-symbols-outlined">category</span>
                <select
                  value={moduleFilter}
                  onChange={(e) => {
                    setModuleFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  {Object.entries(MODULE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <span className="material-symbols-outlined">expand_more</span>
              </label>

              <label className="users-filter-select">
                <span className="material-symbols-outlined">bolt</span>
                <select
                  value={actionFilter}
                  onChange={(e) => {
                    setActionFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  {Object.entries(ACTION_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <span className="material-symbols-outlined">expand_more</span>
              </label>

              <label className="users-filter-select">
                <span className="material-symbols-outlined">verified</span>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="success">Thành công</option>
                  <option value="failed">Thất bại / Lỗi</option>
                </select>
                <span className="material-symbols-outlined">expand_more</span>
              </label>

              <div className="logs-date-field" title="Từ ngày">
                <span>Từ</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <div className="logs-date-field" title="Đến ngày">
                <span>Đến</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </section>

            <div className="logs-table-wrap">
              <table className="logs-table">
                <thead>
                  <tr>
                    <th>Thời gian</th>
                    <th>Người thực hiện</th>
                    <th>Phân hệ / Hành động</th>
                    <th>Mô tả tương tác</th>
                    <th>IP</th>
                    <th>Trạng thái</th>
                    <th style={{ textAlign: "right" }}>Chi tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: "center", padding: "2rem", color: "#64748b" }}>
                        Đang tải nhật ký hệ thống...
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: "center", padding: "2rem", color: "#94a3b8" }}>
                        Chưa có bản ghi nhật ký nào khớp bộ lọc.
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => {
                      const tp = formatTimeParts(log.created_at);
                      return (
                      <tr key={log.id}>
                        <td style={{ whiteSpace: "nowrap" }}>
                          <div style={{ fontWeight: 700, color: "#0f172a", fontSize: "0.84rem" }}>{tp.time}</div>
                          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>{tp.date}</div>
                        </td>
                        <td>
                          <strong>{log.actor_name}</strong>
                          <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                            {ROLE_LABELS[log.actor_role] || log.actor_role}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "4px" }}>
                            <span className="log-badge module">{MODULE_LABELS[log.module] || log.module}</span>
                            <span className={`log-badge ${log.action}`}>{ACTION_LABELS[log.action] || log.action}</span>
                          </div>
                        </td>
                        <td style={{ maxWidth: "360px", wordBreak: "break-word" }}>
                          <div style={{ fontWeight: 500, color: "#0f172a" }}>{log.description}</div>
                          {log.target_label && !String(log.target_label).startsWith("/api/") && (
                            <small style={{ color: "#64748b" }}>Đối tượng: {log.target_label}</small>
                          )}
                        </td>
                        <td style={{ fontSize: "0.78rem", color: "#64748b", whiteSpace: "nowrap" }}>
                          {log.ip_address || "—"}
                        </td>
                        <td>
                          <span className={`log-badge ${log.status}`}>
                            {log.status === "failed" ? "Thất bại" : "Thành công"}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className="btn-sys-secondary"
                            style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                            onClick={() => setSelectedLog(log)}
                          >
                            Xem
                          </button>
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="logs-pagination">
              <span>Tổng cộng: <strong>{total}</strong> bản ghi (Trang {page}/{totalPages})</span>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="btn-sys-secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Trang trước
                </button>
                <button
                  type="button"
                  className="btn-sys-secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Trang sau
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {selectedLog && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1200,
            background: "rgba(15, 23, 42, 0.55)",
            display: "grid",
            placeItems: "center",
            padding: "20px",
          }}
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="system-card"
            style={{ width: "min(620px, 100%)", maxHeight: "90vh", overflowY: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="system-card-header">
              <div>
                <h3>Chi tiết bản ghi nhật ký</h3>
                <p>{formatTime(selectedLog.created_at)} • IP: {selectedLog.ip_address || "Không rõ"}</p>
              </div>
              <button
                type="button"
                className="btn-sys-secondary"
                style={{ padding: "6px 10px" }}
                onClick={() => setSelectedLog(null)}
              >
                Đóng
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "0.86rem" }}>
              <div><strong>Người thực hiện:</strong> {selectedLog.actor_name} ({ROLE_LABELS[selectedLog.actor_role] || selectedLog.actor_role})</div>
              <div><strong>Phân hệ / Hành động:</strong> {MODULE_LABELS[selectedLog.module] || selectedLog.module} — {ACTION_LABELS[selectedLog.action] || selectedLog.action}</div>
              <div><strong>Đối tượng:</strong> {selectedLog.target_label && !String(selectedLog.target_label).startsWith("/api/") ? selectedLog.target_label : (MODULE_LABELS[selectedLog.module] || selectedLog.module)}</div>
              <div><strong>Mô tả:</strong> {selectedLog.description}</div>
              <div><strong>Thiết bị (User-Agent):</strong> <span style={{ color: "#64748b", wordBreak: "break-all" }}>{selectedLog.user_agent || "—"}</span></div>
              {selectedLog.changes && typeof selectedLog.changes === "object" && (
                <div>
                  <strong style={{ display: "block", marginBottom: "8px" }}>Chi tiết thay đổi / dữ liệu tác động:</strong>
                  <div style={{ border: "1px solid #e2e8f0", borderRadius: "10px", overflow: "hidden" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.83rem" }}>
                      <thead>
                        <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                          <th style={{ textAlign: "left", padding: "8px 12px", color: "#64748b", fontWeight: 700 }}>Thông tin</th>
                          <th style={{ textAlign: "left", padding: "8px 12px", color: "#64748b", fontWeight: 700 }}>Chi tiết</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(selectedLog.changes).map(([k, v]) => (
                          <tr key={k} style={{ borderBottom: "1px solid #f1f5f9" }}>
                            <td style={{ padding: "8px 12px", fontWeight: 600, color: "#334155", width: "38%" }}>{k}</td>
                            <td style={{ padding: "8px 12px", color: "#0f172a", wordBreak: "break-word" }}>
                              {v && typeof v === "object" && ("before" in v || "after" in v) ? (
                                <span>
                                  <span style={{ color: "#94a3b8", textDecoration: "line-through", marginRight: 6 }}>
                                    {String(v.before ?? "—")}
                                  </span>
                                  → <strong style={{ color: "#059669", marginLeft: 4 }}>{String(v.after ?? "—")}</strong>
                                </span>
                              ) : typeof v === "object" ? (
                                JSON.stringify(v)
                              ) : (
                                String(v ?? "—")
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
