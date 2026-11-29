import React, { useMemo } from "react";

export function CleaningStatsPanel({
  fields = [],
  bookings = [],
  cleaningStatus = {},
  cleaningHistory = [],
  lostFoundItems = [],
  statsRange = "day",
  setStatsRange,
  statsFieldFilter = "all",
  setStatsFieldFilter,
  selectedDate,
  setSelectedDate,
  pastDatesList = [],
  onExportCSV,
}) {
  const todayStr = new Date().toLocaleDateString("en-CA");
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;

  // Danh sách 7 ngày gần nhất (fallback nếu chưa truyền)
  const availablePastDates = useMemo(() => {
    if (pastDatesList && pastDatesList.length > 0) return pastDatesList;
    const list = [];
    const n = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(n);
      d.setDate(n.getDate() - i);
      const iso = d.toLocaleDateString("en-CA");
      const [year, month, day] = iso.split("-");
      let label = "";
      if (i === 0) label = `Hôm nay (${day}/${month}/${year})`;
      else if (i === 1) label = `Hôm qua (${day}/${month}/${year})`;
      else label = `${i} ngày trước (${day}/${month}/${year})`;
      list.push({ iso, label, displayDate: `${day}/${month}/${year}` });
    }
    return list;
  }, [pastDatesList]);

  // Lọc lịch sử theo khoảng thời gian: Hôm nay / Tuần này / Tháng này / Tất cả / Ngày cụ thể
  const dateFilteredHistory = cleaningHistory.filter((item) => {
    if (!item.date) return false;
    const itemDateStr = String(item.date).slice(0, 10);

    if (statsRange === "all") return true;
    if (statsRange === "custom") {
      return itemDateStr === (selectedDate || todayStr);
    }
    if (statsRange === "day") {
      return itemDateStr === todayStr;
    }
    if (statsRange === "week") {
      const itemDate = new Date(itemDateStr);
      const diffDays = Math.floor((now - itemDate) / dayMs);
      return diffDays >= 0 && diffDays <= 7;
    }
    if (statsRange === "month") {
      return itemDateStr.slice(0, 7) === todayStr.slice(0, 7);
    }
    return true;
  });

  // Lọc tiếp theo sân bóng nếu có chọn
  const filteredHistory = dateFilteredHistory.filter((item) => {
    if (statsFieldFilter === "all") return true;
    return (
      String(item.fieldName || "").toLowerCase().trim() ===
      String(statsFieldFilter).toLowerCase().trim()
    );
  });

  // Tính toán KPI Tổng quan
  const totalCleaned = filteredHistory.length;
  const routineCleaned = filteredHistory.filter((h) => h.type === "match").length;
  const urgentCleaned = filteredHistory.filter((h) => h.type === "urgent").length;

  // Đếm đồ khách bỏ quên ghi nhận trong kỳ
  const periodLostItems = lostFoundItems.filter((item) => {
    if (!item.bookingDate) return true;
    const dStr = String(item.bookingDate).slice(0, 10);
    if (statsRange === "all") return true;
    if (statsRange === "custom") return dStr === (selectedDate || todayStr);
    if (statsRange === "day") return dStr === todayStr;
    if (statsRange === "week") {
      const diff = Math.floor((now - new Date(dStr)) / dayMs);
      return diff >= 0 && diff <= 7;
    }
    if (statsRange === "month") return dStr.slice(0, 7) === todayStr.slice(0, 7);
    return true;
  }).filter((item) => {
    if (statsFieldFilter === "all") return true;
    return (
      String(item.fieldName || "").toLowerCase().trim() ===
      String(statsFieldFilter).toLowerCase().trim()
    );
  });

  // Format ngày kiểu Việt Nam DD/MM/YYYY
  const formatVN = (d) => {
    if (!d) return "";
    const p = String(d).slice(0, 10).split("-");
    return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
  };

  // Tiêu đề khoảng thời gian hiển thị
  const rangeTitle =
    statsRange === "day"
      ? `Hôm nay (${formatVN(todayStr)})`
      : statsRange === "custom"
      ? `Ngày ${formatVN(selectedDate || todayStr)}`
      : statsRange === "week"
      ? "7 ngày gần nhất (Tuần này)"
      : statsRange === "month"
      ? `Tháng ${now.getMonth() + 1}/${now.getFullYear()}`
      : "Toàn bộ thời gian";

  // Thống kê theo từng sân bóng
  const pitchStats = fields.map((field) => {
    const fHistory = dateFilteredHistory.filter(
      (h) =>
        String(h.fieldName || "").toLowerCase().trim() ===
        String(field.field_name || "").toLowerCase().trim()
    );

    const fTotal = fHistory.length;
    const fRoutine = fHistory.filter((h) => h.type === "match").length;
    const fUrgent = fHistory.filter((h) => h.type === "urgent").length;
    const latest = fHistory[0] || null;
    const curStatus = cleaningStatus[field.id] || cleaningStatus[field.field_name] || {};
    const isClean = !curStatus.status || curStatus.status === "clean";

    // Kiểm tra xem sân có ca đang thi đấu ngay lúc này không
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const isOngoingNow = bookings.some((b) => {
      const matchName =
        String(b.field || "").toLowerCase().trim() === String(field.field_name || "").toLowerCase().trim() ||
        String(b.field_id || "") === String(field.id);
      const isToday = String(b.date || b.booking_date || "").slice(0, 10) === todayStr;
      const statusLower = String(b.status || "").toLowerCase();
      if (!matchName || !isToday || statusLower === "cancelled" || statusLower === "completed") return false;

      const timeParts = String(b.time || "").split("-");
      if (timeParts.length < 2) return false;
      const startMatch = timeParts[0].trim().match(/^(\d{1,2}):(\d{2})/);
      const endMatch = timeParts[1].trim().match(/^(\d{1,2}):(\d{2})/);
      if (!startMatch || !endMatch) return false;
      const startMins = parseInt(startMatch[1], 10) * 60 + parseInt(startMatch[2], 10);
      const endMins = parseInt(endMatch[1], 10) * 60 + parseInt(endMatch[2], 10);
      return currentMins >= startMins && currentMins < endMins;
    });

    return {
      field,
      total: fTotal,
      routine: fRoutine,
      urgent: fUrgent,
      latest,
      isClean,
      isOngoingNow,
      curStatus,
      percentage: totalCleaned > 0 ? Math.round((fTotal / totalCleaned) * 100) : 0,
    };
  });

  return (
    <div className="cleaning-stats-container">
      {/* ── THANH ĐIỀU KHIỂN & BỘ LỌC THỐNG KÊ ── */}
      <div className="stats-control-card">
        <div className="stats-control-left">
          <div className="stats-badge-tag">
            <span className="material-symbols-outlined">insights</span>
            <span>BÁO CÁO NĂNG SUẤT VỆ SINH</span>
          </div>
          <h3 className="stats-control-title">Thống kê số ca đã dọn dẹp</h3>
          <p className="stats-control-desc">
            Theo dõi khối lượng công việc và hiệu suất hoàn thành của đội ngũ nhân viên vệ sinh bãi sân cỏ theo <strong>{rangeTitle}</strong>.
          </p>
        </div>

        <div className="stats-control-actions">
          {/* Bộ nút chọn khoảng thời gian */}
          <div className="stats-range-tabs">
            <button
              type="button"
              className={`stats-range-btn ${statsRange === "day" ? "active" : ""}`}
              onClick={() => {
                setStatsRange("day");
                if (setSelectedDate) setSelectedDate(todayStr);
              }}
            >
              <span className="material-symbols-outlined">today</span>
              Hôm nay
            </button>
            <button
              type="button"
              className={`stats-range-btn ${statsRange === "week" ? "active" : ""}`}
              onClick={() => setStatsRange("week")}
            >
              <span className="material-symbols-outlined">date_range</span>
              Tuần này
            </button>
            <button
              type="button"
              className={`stats-range-btn ${statsRange === "month" ? "active" : ""}`}
              onClick={() => setStatsRange("month")}
            >
              <span className="material-symbols-outlined">calendar_month</span>
              Tháng này
            </button>
            <button
              type="button"
              className={`stats-range-btn ${statsRange === "all" ? "active" : ""}`}
              onClick={() => setStatsRange("all")}
            >
              <span className="material-symbols-outlined">history</span>
              Tất cả
            </button>
          </div>

          {/* Dropdown chọn ngày trong 7 ngày gần nhất */}
          <div className="stats-field-select-wrapper stats-date-select-wrapper">
            <span className="material-symbols-outlined select-icon">calendar_today</span>
            <select
              className="stats-field-select"
              value={statsRange === "custom" || statsRange === "day" ? (selectedDate || todayStr) : ""}
              onChange={(e) => {
                const val = e.target.value;
                if (val) {
                  if (setSelectedDate) setSelectedDate(val);
                  if (val === todayStr) {
                    setStatsRange("day");
                  } else {
                    setStatsRange("custom");
                  }
                }
              }}
              title="Chọn ngày trong 7 ngày gần nhất"
            >
              <option value="" disabled>-- Chọn ngày --</option>
              {availablePastDates.map((item) => (
                <option key={item.iso} value={item.iso}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {/* Dropdown lọc theo từng sân */}
          <div className="stats-field-select-wrapper">
            <span className="material-symbols-outlined select-icon">filter_alt</span>
            <select
              className="stats-field-select"
              value={statsFieldFilter}
              onChange={(e) => setStatsFieldFilter(e.target.value)}
            >
              <option value="all">Tất cả {fields.length} sân bóng</option>
              {fields.map((f) => (
                <option key={f.id} value={f.field_name}>
                  {f.field_name} ({f.field_type || "Sân cỏ"})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ── 4 THẺ KPI CHỈ SỐ VỆ SINH ── */}
      <div className="stats-kpi-grid">
        {/* KPI 1: Tổng số ca đã dọn */}
        <div className="kpi-card kpi-purple">
          <div className="kpi-card-header">
            <div className="kpi-icon-box">
              <span className="material-symbols-outlined">cleaning_services</span>
            </div>
            <span className="kpi-tag-chip">Năng suất tổng</span>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-number">{totalCleaned}</span>
            <span className="kpi-unit">ca dọn</span>
          </div>
          <p className="kpi-label">Tổng số ca đã dọn thành công</p>
          <div className="kpi-subtext">
            <span>Áp dụng cho: <strong>{rangeTitle}</strong></span>
          </div>
        </div>

        {/* KPI 2: Ca đón khách định kỳ */}
        <div className="kpi-card kpi-green">
          <div className="kpi-card-header">
            <div className="kpi-icon-box">
              <span className="material-symbols-outlined">task_alt</span>
            </div>
            <span className="kpi-tag-chip">Theo lịch đặt</span>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-number">{routineCleaned}</span>
            <span className="kpi-unit">ca</span>
          </div>
          <p className="kpi-label">Dọn đón khách định kỳ sau ca</p>
          <div className="kpi-subtext">
            <span>Chiếm <strong>{totalCleaned > 0 ? Math.round((routineCleaned / totalCleaned) * 100) : 0}%</strong> tổng lượt tác nghiệp</span>
          </div>
        </div>

        {/* KPI 3: Ca dọn khẩn cấp */}
        <div className="kpi-card kpi-red">
          <div className="kpi-card-header">
            <div className="kpi-icon-box">
              <span className="material-symbols-outlined">notification_important</span>
            </div>
            <span className="kpi-tag-chip">Khẩn cấp</span>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-number">{urgentCleaned}</span>
            <span className="kpi-unit">ca</span>
          </div>
          <p className="kpi-label">Yêu cầu dọn khẩn cấp từ Quản lý</p>
          <div className="kpi-subtext">
            <span>Xử lý sự cố đổ nước, rác giải đấu</span>
          </div>
        </div>

        {/* KPI 4: Đồ khách bỏ quên */}
        <div className="kpi-card kpi-blue">
          <div className="kpi-card-header">
            <div className="kpi-icon-box">
              <span className="material-symbols-outlined">luggage</span>
            </div>
            <span className="kpi-tag-chip">Bàn giao Lễ tân</span>
          </div>
          <div className="kpi-value-row">
            <span className="kpi-number">{periodLostItems.length}</span>
            <span className="kpi-unit">món đồ</span>
          </div>
          <p className="kpi-label">Đồ đạc để quên được phát hiện</p>
          <div className="kpi-subtext">
            <span>Đã ghi nhận vào kho Lost &amp; Found</span>
          </div>
        </div>
      </div>

      {/* ── BẢNG CHI TIẾT THỐNG KÊ THEO TỪNG SÂN BÓNG ── */}
      <div className="stats-table-card">
        <div className="stats-table-header">
          <div>
            <h4 className="stats-section-title">
              <span className="material-symbols-outlined">view_list</span>
              Bảng thống kê số ca đã dọn theo từng sân bóng
            </h4>
            <p className="stats-section-sub">
              So sánh khối lượng ca dọn giữa các sân trong <strong>{rangeTitle}</strong>
            </p>
          </div>
          <span className="stats-badge-count">{pitchStats.length} sân bóng</span>
        </div>

        <div className="stats-table-wrapper">
          <table className="stats-data-table">
            <thead>
              <tr>
                <th>Sân bóng &amp; Quy chuẩn</th>
                <th>Tổng số ca đã dọn</th>
                <th>Tỉ trọng đóng góp</th>
                <th>Phân loại tác nghiệp</th>
                <th>Ca dọn gần nhất</th>
                <th className="text-right">Trạng thái sân hiện tại</th>
              </tr>
            </thead>
            <tbody>
              {pitchStats.map((item) => {
                const isSelected =
                  statsFieldFilter !== "all" &&
                  String(item.field.field_name).toLowerCase().trim() ===
                  String(statsFieldFilter).toLowerCase().trim();

                return (
                  <tr key={item.field.id} className={isSelected ? "row-highlight" : ""}>
                    {/* Cột 1: Sân bóng */}
                    <td>
                      <div className="pitch-name-cell">
                        <div className="pitch-icon-box">
                          <span className="material-symbols-outlined">sports_soccer</span>
                        </div>
                        <div>
                          <strong className="pitch-name-title">{item.field.field_name}</strong>
                          <span className="pitch-name-type">
                            {item.field.field_type || "Sân cỏ nhân tạo"}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Cột 2: Tổng ca dọn */}
                    <td>
                      <div className="pitch-count-badge">
                        <span className="material-symbols-outlined">done_all</span>
                        <strong>{item.total}</strong>
                        <span>ca</span>
                      </div>
                    </td>

                    {/* Cột 3: Tỉ trọng % */}
                    <td>
                      <div className="pitch-progress-wrapper">
                        <div className="pitch-progress-bar">
                          <div
                            className="pitch-progress-fill"
                            style={{ width: `${Math.max(item.percentage, 4)}%` }}
                          />
                        </div>
                        <span className="pitch-progress-text">{item.percentage}%</span>
                      </div>
                    </td>

                    {/* Cột 4: Phân loại */}
                    <td>
                      <div className="pitch-type-tags">
                        <span className="type-tag tag-routine" title="Ca dọn định kỳ">
                          <span className="material-symbols-outlined">schedule</span>
                          Định kỳ: <strong>{item.routine}</strong>
                        </span>
                        {item.urgent > 0 && (
                          <span className="type-tag tag-urgent" title="Ca dọn khẩn cấp">
                            <span className="material-symbols-outlined">warning</span>
                            Khẩn cấp: <strong>{item.urgent}</strong>
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Cột 5: Ca dọn gần nhất */}
                    <td>
                      {item.latest ? (
                        <div className="pitch-latest-cell">
                          <div className="latest-slot-row">
                            <span className="material-symbols-outlined">history</span>
                            <strong>Ca {item.latest.slotTime}</strong>
                          </div>
                          <span className="latest-sub">
                            {formatVN(item.latest.date)} ({item.latest.completedAt})
                            {item.latest.cleanerName ? ` • ${item.latest.cleanerName}` : ""}
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted-empty">Chưa có ca dọn trong kỳ</span>
                      )}
                    </td>

                    {/* Cột 6: Trạng thái hiện tại */}
                    <td className="text-right">
                      {item.isOngoingNow ? (
                        <span className="current-status-pill pill-ongoing" style={{ background: "#eff6ff", color: "#2563eb", border: "1px solid #bfdbfe" }}>
                          <span className="material-symbols-outlined">sports_soccer</span>
                          Đang thi đấu
                        </span>
                      ) : !item.isClean && item.curStatus.status === "in_progress" ? (
                        <span className="current-status-pill pill-progress">
                          <span className="material-symbols-outlined">hourglass_top</span>
                          Đang dọn
                        </span>
                      ) : !item.isClean || item.curStatus.status === "needs_clean" ? (
                        <span className="current-status-pill pill-urgent">
                          <span className="material-symbols-outlined">priority_high</span>
                          Cần dọn
                        </span>
                      ) : (
                        <span className="current-status-pill pill-clean">
                          <span className="material-symbols-outlined">check_circle</span>
                          Sạch sẽ
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── NHẬT KÝ CHI TIẾT TỪNG CA DỌN ĐÃ HOÀN TẤT ── */}
      <div className="stats-table-card">
        <div className="stats-table-header">
          <div>
            <h4 className="stats-section-title">
              <span className="material-symbols-outlined">history_edu</span>
              Nhật ký tác nghiệp chi tiết các ca vệ sinh sân bãi
            </h4>
            <p className="stats-section-sub">
              Danh sách chi tiết từng ca dọn dẹp được ghi nhận ({filteredHistory.length} ca)
            </p>
          </div>
          {onExportCSV && (
            <button
              type="button"
              className="btn-export-stats-csv"
              onClick={() => onExportCSV(filteredHistory, statsRange)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                padding: "0.45rem 0.95rem",
                fontSize: "0.82rem",
                fontWeight: 700,
                color: "#059669",
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                borderRadius: "0.5rem",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: "1.05rem" }}>
                download
              </span>
              Xuất CSV
            </button>
          )}
        </div>

        {filteredHistory.length === 0 ? (
          <div className="stats-empty-state">
            <span className="material-symbols-outlined empty-icon">assignment_late</span>
            <p className="empty-title">Không tìm thấy ca dọn dẹp nào trong khoảng thời gian này</p>
            <span className="empty-sub">
              Dữ liệu sẽ tự động ghi nhận khi nhân viên thực hiện thao tác hoàn thành ca vệ sinh sân bãi thực tế.
            </span>
          </div>
        ) : (
          <div className="stats-table-wrapper">
            <table className="stats-data-table">
              <thead>
                <tr>
                  <th style={{ width: "19%" }}>Phiếu &amp; Sân bóng</th>
                  <th style={{ width: "31%" }}>Hạng mục &amp; Ghi chú vệ sinh</th>
                  <th style={{ width: "17%" }}>Nguồn báo &amp; Thời gian</th>
                  <th style={{ width: "11%" }}>Khung giờ ca đá</th>
                  <th style={{ width: "10%" }}>Hoàn tất</th>
                  <th style={{ width: "12%", textAlign: "center" }}>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((h, idx) => {
                  const isUrgent = h.type === "urgent";
                  return (
                    <tr key={h.id || idx}>
                      {/* Cột 1: Phiếu & Sân bóng */}
                      <td>
                        <div className="m-ticket-cell">
                          <span className="inv-id">#{String(h.id || idx + 1).slice(0, 8)}</span>
                          <strong className="m-field-name">{h.fieldName || "Sân bóng"}</strong>
                        </div>
                      </td>

                      {/* Cột 2: Hạng mục & Ghi chú */}
                      <td>
                        <div className="m-issue-cell">
                          <div className="m-issue-tags">
                            <span className="field-badge">
                              {h.fieldType || "Sân cỏ nhân tạo"}
                            </span>
                            <span
                              className={`priority-badge priority-${isUrgent ? "high" : "normal"}`}
                            >
                              {isUrgent ? "Khẩn cấp" : "Định kỳ"}
                            </span>
                          </div>
                          <span className="issue-desc" title={h.notes}>
                            {h.notes || h.reason || "Đã dọn dẹp sạch sẽ đúng tiêu chuẩn"}
                          </span>
                        </div>
                      </td>

                      {/* Cột 3: Nguồn báo & Thời gian */}
                      <td>
                        <div className="tx-time-cell">
                          <span className="tx-date-main">{formatVN(h.date)}</span>
                          <small className="tx-time-sub" style={{ display: "flex", alignItems: "center", gap: 3 }}>
                            <span className="material-symbols-outlined" style={{ fontSize: "0.8rem", color: "#059669" }}>
                              cleaning_services
                            </span>
                            {h.cleanerName || h.reportedBy || "Nhân viên vệ sinh"}
                          </small>
                        </div>
                      </td>

                      {/* Cột 4: Khung giờ ca đá */}
                      <td>
                        <strong style={{ color: "#2563eb", fontSize: "0.85rem", fontWeight: 700 }}>
                          {h.slotTime || "Sau trận"}
                        </strong>
                      </td>

                      {/* Cột 5: Hoàn tất */}
                      <td>
                        <span style={{ color: "#059669", fontSize: "0.8rem", fontWeight: 600 }}>
                          {h.completedAt ? `Lúc ${h.completedAt}` : "Đã xong"}
                        </span>
                      </td>

                      {/* Cột 6: Trạng thái */}
                      <td style={{ textAlign: "center" }}>
                        <span className="tx-badge success">
                          <span className="tx-badge-dot" />
                          Đã dọn xong
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default CleaningStatsPanel;

