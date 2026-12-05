import React, { useState, useEffect, useMemo, useContext } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
    ActivityIndicator,
    TextInput,
    Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getRevenueAnalyticsApi } from '../api/paymentsApi';
import { getStaffBookingsApi } from '../api/bookingsApi';
import { getMaintenanceIssuesApi } from '../api/facilityApi';
import { getFieldsApi } from '../api/fieldsApi';
import AdminBottomNav from '../components/AdminBottomNav';
import useFocusPolling from '../hooks/useFocusPolling';
import apiCache from '../utils/apiCache';
import { AuthContext } from '../context/AuthContext';
import { isManagementRole } from '../utils/rbac';

const formatCurrency = (val) => {
    return Number(val || 0).toLocaleString('vi-VN');
};

const formatDateVN = (dStr) => {
    if (!dStr) return '';
    const clean = String(dStr).split('T')[0];
    const parts = clean.split('-');
    if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dStr;
};

export default function AdminRevenueScreen({ navigation }) {
    const { user } = useContext(AuthContext);
    // 2 Tab chính đồng bộ 100% với Web: 'revenue' (Tổng quan doanh thu) | 'maintenance' (Chi phí bảo trì)
    const [activeMainTab, setActiveMainTab] = useState('revenue');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [analytics, setAnalytics] = useState(null);
    const [transactions, setTransactions] = useState([]);
    const [maintIssues, setMaintIssues] = useState([]);
    const [fieldsList, setFieldsList] = useState([]);

    // BỘ LỌC ĐỒNG BỘ CHUẨN BẢN WEB: CHỌN SÂN & CHỌN NGÀY (7 NGÀY GẦN NHẤT)
    const [selectedField, setSelectedField] = useState('all'); // 'all' | field_id
    const [selectedSpecificDate, setSelectedSpecificDate] = useState(null); // 'YYYY-MM-DD' | null
    const [fieldModalVisible, setFieldModalVisible] = useState(false);
    const [dateModalVisible, setDateModalVisible] = useState(false);

    // MẶC ĐỊNH VÀO TRANG LÀ TAB "HÔM NAY"
    const [selectedPeriod, setSelectedPeriod] = useState('today'); // 'today' | 'week' | 'month' | 'year' | 'all' | 'custom_date'
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'success' | 'info' | 'pending' | 'cancelled'
    const [searchQuery, setSearchQuery] = useState('');

    const loadData = async (isManual = false) => {
        if (isManual) setRefreshing(true);
        try {
            const [revRes, bookRes, maintRes, fieldRes] = await Promise.allSettled([
                getRevenueAnalyticsApi({
                    year: selectedYear,
                    field_id: selectedField !== 'all' ? selectedField : undefined,
                }),
                getStaffBookingsApi(),
                getMaintenanceIssuesApi(),
                getFieldsApi()
            ]);

            if (revRes.status === 'fulfilled' && revRes.value) {
                setAnalytics(revRes.value);
            }
            if (bookRes.status === 'fulfilled') {
                const list = Array.isArray(bookRes.value) ? bookRes.value : (bookRes.value?.results || []);
                setTransactions(list);
            }
            if (maintRes.status === 'fulfilled') {
                const mList = Array.isArray(maintRes.value) ? maintRes.value : (maintRes.value?.results || []);
                setMaintIssues(mList);
            }

            // Nạp danh sách Sân bóng (Hỗ trợ cấu trúc { fields: [...] } và fallback trích xuất từ dữ liệu thực tế)
            const fData = fieldRes.status === 'fulfilled' ? fieldRes.value : null;
            let fList = fData?.fields || fData?.results || (Array.isArray(fData) ? fData : []);

            if (fList.length === 0) {
                const fMap = {};
                const bList = Array.isArray(bookRes.value) ? bookRes.value : (bookRes.value?.results || []);
                const rList = Array.isArray(revRes.value?.transactions) ? revRes.value.transactions : [];
                const mList = Array.isArray(maintRes.value) ? maintRes.value : (maintRes.value?.results || []);
                [...bList, ...rList, ...mList].forEach((item) => {
                    const name = item.field_name || item.fieldName || item.field;
                    const id = item.field_id || item.fieldId || name;
                    if (name && !fMap[name]) {
                        fMap[name] = { id: id || name, field_name: name };
                    }
                });
                fList = Object.values(fMap);
            }

            // Dự phòng danh sách các sân nếu chưa có dữ liệu mạng
            if (fList.length === 0) {
                fList = [
                    { id: 'duytan', field_name: 'Sân bóng đá Duy Tân' },
                    { id: 'trungvuong', field_name: 'Sân bóng đá Trưng Vương - BK8' },
                    { id: 'tranghoang', field_name: 'Sân Bóng Trang Hoàng' },
                    { id: 'chuyenviet', field_name: 'Sân bóng đá Chuyên Việt' }
                ];
            }
            setFieldsList(fList);
        } catch (e) {
            console.warn('Lỗi tải doanh thu:', e.message);
        } finally {
            setLoading(false);
            if (isManual) setRefreshing(false);
        }
    };

    useFocusPolling(() => loadData(false), 20000, [selectedYear, selectedField]);

    useEffect(() => {
        const handleSync = (e) => {
            try {
                const eventData = e?.detail || (e?.newValue ? JSON.parse(e.newValue) : null);
                if (
                    eventData?.type?.startsWith('booking_') ||
                    eventData?.type?.startsWith('payment_') ||
                    eventData?.type?.startsWith('maintenance_') ||
                    eventData?.type === 'field_maintenance_resolved' ||
                    eventData?.type === 'services_updated'
                ) {
                    loadData(false);
                }
            } catch {}
        };

        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            window.addEventListener('football_sync', handleSync);
            window.addEventListener('storage', handleSync);
        }

        return () => {
            if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
                window.removeEventListener('football_sync', handleSync);
                window.removeEventListener('storage', handleSync);
            }
        };
    }, [selectedYear, selectedField]);

    const onRefresh = () => {
        apiCache.clear();
        loadData(true);
    };

    // Danh sách 7 ngày gần nhất để chọn xem doanh thu theo ngày (Đồng bộ 100% với Web)
    const pastDatesList = useMemo(() => {
        const list = [];
        const now = new Date();
        for (let i = 0; i < 7; i++) {
            const d = new Date(now);
            d.setDate(now.getDate() - i);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            const iso = `${y}-${m}-${day}`;
            let label = '';
            if (i === 0) label = `Hôm nay (${day}/${m}/${y})`;
            else if (i === 1) label = `Hôm qua (${day}/${m}/${y})`;
            else label = `${i} ngày trước (${day}/${m}/${y})`;
            list.push({
                iso,
                label,
                shortLabel: i === 0 ? `Hôm nay (${day}/${m})` : i === 1 ? `Hôm qua (${day}/${m})` : `${day}/${m}/${y}`,
                displayDate: `${day}/${m}/${y}`,
                day,
                month: m,
                year: y
            });
        }
        return list;
    }, []);

    // Hàm kiểm tra ngày thuộc kỳ báo cáo hoặc ngày cụ thể (Đồng bộ chuẩn từ revenue.jsx)
    const isDateInPeriod = (dStr, period, specificDate = null) => {
        if (!dStr) return true;
        let tDate = null;
        if (typeof dStr === 'string' && dStr.includes('/')) {
            const parts = dStr.split(' ')[0].split('/');
            if (parts.length === 3) tDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
        } else {
            tDate = new Date(dStr);
        }
        if (!tDate || isNaN(tDate.getTime())) return true;

        // Nếu đang chọn một ngày cụ thể từ danh sách các ngày đã qua
        if (specificDate) {
            const [sYear, sMonth, sDay] = specificDate.split('-').map(Number);
            return (
                tDate.getFullYear() === sYear &&
                tDate.getMonth() + 1 === sMonth &&
                tDate.getDate() === sDay
            );
        }

        if (!period || period === 'all') return true;

        const now = new Date();
        if (period === 'today') {
            return (
                tDate.getFullYear() === now.getFullYear() &&
                tDate.getMonth() === now.getMonth() &&
                tDate.getDate() === now.getDate()
            );
        }
        if (period === 'week') {
            const diffDays = (now - tDate) / (1000 * 60 * 60 * 24);
            return diffDays >= 0 && diffDays <= 7;
        }
        if (period === 'month') {
            return tDate.getFullYear() === now.getFullYear() && tDate.getMonth() === now.getMonth();
        }
        if (period === 'year') {
            return tDate.getFullYear() === now.getFullYear();
        }
        return true;
    };

    // Chuẩn hóa danh sách giao dịch từ Backend
    const rawTxList = useMemo(() => {
        if (analytics?.transactions && Array.isArray(analytics.transactions) && analytics.transactions.length > 0) {
            return analytics.transactions;
        }
        // Fallback sang bookings list nếu chưa tải được analytics
        return (transactions || []).map((b) => ({
            id: b.id ? (String(b.id).startsWith('BK') ? b.id : `BK${String(b.id).slice(0, 8).toUpperCase()}`) : 'BK',
            full_id: String(b.id || ''),
            name: b.customer_name || b.user_name || 'Khách vãng lai',
            phone: b.customer_phone || b.phone || '',
            field_id: String(b.field_id || b.field || ''),
            field: b.field_name || 'Sân bóng đá',
            date: b.booking_date ? `${formatDateVN(b.booking_date)} - ${String(b.start_time || '').slice(0, 5)}` : 'Hôm nay',
            booking_date: String(b.booking_date || ''),
            price: Number(b.total_price || b.total_amount || 0),
            discount: Number(b.discount_amount || 0),
            payment_method: String(b.payment_method || '').toLowerCase().includes('vietqr') ? 'Chuyển khoản VietQR' : 'Tiền mặt tại sân',
            status_class: ['completed', 'hoàn thành'].includes(String(b.status).toLowerCase()) ? 'success' : ['confirmed', 'đã xác nhận'].includes(String(b.status).toLowerCase()) ? 'info' : ['cancelled', 'hủy', 'đã hủy'].includes(String(b.status).toLowerCase()) ? 'cancelled' : 'pending',
            status_label: ['completed', 'hoàn thành'].includes(String(b.status).toLowerCase()) ? 'Hoàn thành' : ['confirmed', 'đã xác nhận'].includes(String(b.status).toLowerCase()) ? 'Đã xác nhận' : ['cancelled', 'hủy', 'đã hủy'].includes(String(b.status).toLowerCase()) ? 'Đã hủy' : 'Chờ xử lý',
            created_at: b.created_at || null,
        }));
    }, [analytics, transactions]);

    // Lọc danh sách giao dịch theo Sân bóng được chọn
    const filteredByField = useMemo(() => {
        if (!selectedField || selectedField === 'all') return rawTxList;
        const targetFieldObj = fieldsList.find((f) => String(f.id) === String(selectedField) || f.field_name === selectedField);
        const targetName = targetFieldObj ? (targetFieldObj.field_name || targetFieldObj.name || '').toLowerCase() : String(selectedField).toLowerCase();
        return rawTxList.filter((t) => {
            const matchId = String(t.field_id || t.fieldId || '') === String(selectedField);
            const tField = String(t.field || t.fieldName || '').toLowerCase();
            const matchName = targetName && (tField.includes(targetName) || targetName.includes(tField));
            return matchId || matchName;
        });
    }, [rawTxList, selectedField, fieldsList]);

    // Lọc sự cố bảo trì theo Sân bóng được chọn
    const filteredMaintIssues = useMemo(() => {
        if (!selectedField || selectedField === 'all') return maintIssues;
        const targetFieldObj = fieldsList.find((f) => String(f.id) === String(selectedField) || f.field_name === selectedField);
        const targetName = targetFieldObj ? (targetFieldObj.field_name || targetFieldObj.name || '').toLowerCase() : String(selectedField).toLowerCase();
        return maintIssues.filter((i) => {
            const matchId = String(i.field_id || i.fieldId || '') === String(selectedField);
            const iField = String(i.fieldName || i.field_name || '').toLowerCase();
            const matchName = targetName && (iField.includes(targetName) || targetName.includes(iField));
            return matchId || matchName;
        });
    }, [maintIssues, selectedField, fieldsList]);

    // Tính toán KPI Doanh thu theo kỳ đã chọn & ngày cụ thể & sân đã chọn (đồng bộ chuẩn Web)
    const activeSummary = useMemo(() => {
        const defaultSummary = {
            total_revenue: 0,
            expected_revenue: 0,
            today_revenue: 0,
            this_month_revenue: 0,
            last_month_revenue: 0,
            growth_pct: 0,
            total_orders: 0,
            successful_orders: 0,
            cancelled_orders: 0,
            pending_orders: 0,
            avg_order_value: 0,
            total_discount: 0
        };
        const summary = analytics?.summary || defaultSummary;

        if (selectedPeriod === 'all' && !selectedSpecificDate && selectedField === 'all') {
            return summary;
        }

        const filteredTxs = filteredByField.filter((t) =>
            isDateInPeriod(t.booking_date || t.date || t.created_at, selectedPeriod, selectedSpecificDate)
        );

        const completedTxs = filteredTxs.filter((t) => t.status_class === 'success');
        const totalRev = completedTxs.reduce((sum, t) => sum + (Number(t.price) || 0), 0);
        const successfulOrders = completedTxs.length;
        const totalOrders = filteredTxs.length;
        const cancelledOrders = filteredTxs.filter((t) => t.status_class === 'cancelled').length;
        const avgOrderValue = successfulOrders > 0 ? Math.round(totalRev / successfulOrders) : 0;

        return {
            ...summary,
            total_revenue: totalRev,
            successful_orders: successfulOrders,
            total_orders: totalOrders,
            cancelled_orders: cancelledOrders,
            avg_order_value: avgOrderValue,
        };
    }, [analytics, filteredByField, selectedPeriod, selectedSpecificDate, selectedField]);

    // Lọc danh sách giao dịch: BỎ HOÀN TOÀN CÁC GIAO DỊCH 0 ĐỒNG, LỌC THEO SÂN & THEO KỲ HOẶC NGÀY CỤ THỂ
    const filteredTx = useMemo(() => {
        return filteredByField.filter((t) => {
            const price = Number(t.price || 0);

            // 1. Loại bỏ giao dịch <= 0đ
            if (price <= 0) return false;

            // 2. Lọc theo kỳ thời gian hoặc ngày cụ thể
            if (!isDateInPeriod(t.booking_date || t.date || t.created_at, selectedPeriod, selectedSpecificDate)) {
                return false;
            }

            // 3. Lọc theo trạng thái
            if (statusFilter !== 'all') {
                if (statusFilter === 'success' && t.status_class !== 'success') return false;
                if (statusFilter === 'info' && t.status_class !== 'info') return false;
                if (statusFilter === 'pending' && t.status_class !== 'pending') return false;
                if (statusFilter === 'cancelled' && t.status_class !== 'cancelled') return false;
            }

            // 4. Tìm kiếm từ khóa
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const id = String(t.id || '').toLowerCase();
                const name = String(t.name || '').toLowerCase();
                const phone = String(t.phone || '').toLowerCase();
                const field = String(t.field || '').toLowerCase();
                if (!id.includes(q) && !name.includes(q) && !phone.includes(q) && !field.includes(q)) {
                    return false;
                }
            }

            return true;
        });
    }, [filteredByField, selectedPeriod, selectedSpecificDate, statusFilter, searchQuery]);

    // Thống kê chi phí bảo trì (Tab 2)
    const maintStats = useMemo(() => {
        const actualCost = (filteredMaintIssues || [])
            .filter((i) => i.status === 'done' || i.status === 'resolved')
            .reduce((sum, i) => sum + (parseFloat(i.cost || i.actual_cost) || 0), 0);

        const doneCount = (filteredMaintIssues || []).filter((i) => i.status === 'done' || i.status === 'resolved').length;
        const activeCount = (filteredMaintIssues || []).filter((i) => i.status !== 'done' && i.status !== 'resolved').length;
        const totalRevenue = Number(analytics?.summary?.total_revenue || 0);
        const costRatio = totalRevenue > 0 ? ((actualCost / totalRevenue) * 100).toFixed(1) : '0';

        return { actualCost, doneCount, activeCount, costRatio, totalRevenue };
    }, [filteredMaintIssues, analytics]);

    // Tính toán dữ liệu 12 tháng đảm bảo luôn hiển thị biểu đồ và chiều cao pixel chính xác
    const monthlyStatsData = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth() + 1; // 1-12

        // Khởi tạo khung 12 tháng chuẩn
        const months = Array.from({ length: 12 }, (_, i) => i + 1);
        const monthMap = {};
        months.forEach((m) => {
            monthMap[m] = {
                month: m,
                label: `T${m}`,
                revenue: 0,
                count: 0,
                isCurrent: selectedYear === currentYear && m === currentMonth,
                isFuture: selectedYear === currentYear && m > currentMonth,
            };
        });

        // 1. Nạp từ backend nếu có
        if (analytics?.monthly_stats && Array.isArray(analytics.monthly_stats) && analytics.monthly_stats.length > 0) {
            analytics.monthly_stats.forEach((bm) => {
                const mNum = Number(bm.month || (bm.label ? bm.label.replace('T', '') : 0));
                if (monthMap[mNum]) {
                    monthMap[mNum].revenue = Number(bm.revenue || 0);
                    monthMap[mNum].count = Number(bm.count || 0);
                    if (bm.is_current !== undefined) monthMap[mNum].isCurrent = bm.is_current;
                }
            });
        }

        // 2. Đồng bộ chắc chắn tháng này và tháng trước từ analytics summary
        if (selectedYear === currentYear) {
            const thisMonthRev = Number(analytics?.summary?.this_month_revenue || 0);
            if (thisMonthRev > 0 && monthMap[currentMonth].revenue === 0) {
                monthMap[currentMonth].revenue = thisMonthRev;
            }

            const lastM = currentMonth > 1 ? currentMonth - 1 : 12;
            const lastMonthRev = Number(analytics?.summary?.last_month_revenue || 0);
            if (lastMonthRev > 0 && monthMap[lastM].revenue === 0) {
                monthMap[lastM].revenue = lastMonthRev;
            }
        }

        // 3. Nếu tổng doanh thu các tháng từ backend = 0, tính trực tiếp từ danh sách đơn đặt sân (rawTxList)
        const totalRevFromBackend = Object.values(monthMap).reduce((s, m) => s + m.revenue, 0);
        if (totalRevFromBackend === 0 && rawTxList.length > 0) {
            rawTxList.forEach((t) => {
                const dStr = t.booking_date || t.date || t.created_at;
                if (!dStr) return;
                let d = null;
                if (typeof dStr === 'string' && dStr.includes('/')) {
                    const parts = dStr.split(' ')[0].split('/');
                    if (parts.length === 3) d = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
                } else {
                    d = new Date(dStr);
                }
                if (d && !isNaN(d.getTime())) {
                    if (d.getFullYear() === selectedYear) {
                        const mNum = d.getMonth() + 1;
                        const price = Number(t.price || 0);
                        if (monthMap[mNum]) {
                            monthMap[mNum].revenue += price;
                            monthMap[mNum].count += 1;
                        }
                    }
                }
            });
        }

        const list = Object.values(monthMap);
        const maxVal = Math.max(...list.map((m) => m.revenue), 1);

        return list.map((m) => {
            const rev = m.revenue;
            // Chiều cao pixel từ 12px (khi 0đ làm đế móng) đến 85px (khi đạt max)
            const barHeightPx = rev > 0 ? Math.max(26, Math.round((rev / maxVal) * 85)) : 10;
            return {
                ...m,
                barHeightPx,
            };
        });
    }, [analytics, rawTxList, selectedYear]);

    // Rút gọn thông tin sự cố bảo trì gọn gàng, chắt lọc cốt lõi nhất
    const getCleanIssueInfo = (item) => {
        let rawField = item.fieldName || item.field_name || 'Sân bóng';
        let fieldShort = rawField.replace(/Sân bóng đá\s*/i, 'Sân ').replace(/Sân bóng\s*/i, 'Sân ').trim();

        let desc = (item.description || '').trim();
        let cat = (item.category || 'Thiết bị').trim();

        // Cắt bỏ phần tiền tố [Ca ...] nếu có
        if (desc.startsWith('[')) {
            const closeIdx = desc.indexOf(']');
            if (closeIdx !== -1) {
                desc = desc.slice(closeIdx + 1).trim();
            }
        }

        // Nếu có dấu : thì lấy nội dung sau dấu :
        if (desc.includes(':')) {
            const parts = desc.split(':');
            desc = parts[parts.length - 1].trim();
        }

        let shortIssue = desc && desc.length <= 40 ? desc : (cat || desc || 'Sự cố thiết bị');
        if (shortIssue.length > 36) {
            shortIssue = shortIssue.slice(0, 33) + '...';
        }

        const shortCode = item.id ? `PH-${String(item.id).slice(-6).toUpperCase()}` : 'PH-01';

        return { fieldShort, shortIssue, shortCode, category: cat };
    };

    const selectedFieldObj = useMemo(() => {
        if (!selectedField || selectedField === 'all') return null;
        return fieldsList.find((f) => String(f.id) === String(selectedField) || f.field_name === selectedField);
    }, [fieldsList, selectedField]);

    const selectedDateObj = useMemo(() => {
        return pastDatesList.find((d) => d.iso === selectedSpecificDate);
    }, [pastDatesList, selectedSpecificDate]);

    let periodBadge = 'Hôm nay';
    let periodLabel = 'Doanh thu hôm nay';

    if (selectedSpecificDate) {
        const [y, m, d] = selectedSpecificDate.split('-');
        periodBadge = `${d}/${m}/${y}`;
        periodLabel = `Doanh thu ngày ${d}/${m}/${y}`;
    } else if (selectedPeriod === 'today') {
        periodBadge = 'Hôm nay';
        periodLabel = 'Doanh thu hôm nay';
    } else if (selectedPeriod === 'week') {
        periodBadge = 'Tuần này';
        periodLabel = 'Doanh thu tuần này';
    } else if (selectedPeriod === 'month') {
        periodBadge = 'Tháng này';
        periodLabel = 'Doanh thu tháng này';
    } else if (selectedPeriod === 'year') {
        periodBadge = 'Năm nay';
        periodLabel = 'Doanh thu năm nay';
    } else {
        periodBadge = 'Toàn thời gian';
        periodLabel = 'Tổng doanh thu thực tế';
    }

    if (selectedField !== 'all' && selectedFieldObj) {
        periodLabel += ` (${selectedFieldObj.field_name})`;
    }

    const isPositiveGrowth = (analytics?.summary?.growth_pct ?? 0) >= 0;

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.responsiveContainer}>
                {/* Header Đồng bộ chuẩn Admin */}
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        {navigation.canGoBack() && (
                            <TouchableOpacity
                                style={styles.backButton}
                                onPress={() => navigation.goBack()}
                            >
                                <Ionicons name="arrow-back" size={20} color="#111827" />
                            </TouchableOpacity>
                        )}

                        <View style={styles.brandIconBox}>
                            <Ionicons name="stats-chart" size={18} color="#ffffff" />
                        </View>

                        <View style={{ marginLeft: 10 }}>
                            <Text style={styles.headerTitle}>Báo Cáo Doanh Thu</Text>
                            <Text style={styles.headerSubtitle}>TÀI CHÍNH & HIỆU QUẢ KINH DOANH SÂN</Text>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.refreshBtn} onPress={onRefresh} disabled={loading}>
                        <Ionicons name="sync" size={18} color="#006b2c" />
                    </TouchableOpacity>
                </View>

                {/* 2 Tab Chính: Doanh thu & Chi phí bảo trì (Đúng theo bản Web) */}
                <View style={styles.mainNavTabs}>
                    <TouchableOpacity
                        style={[styles.mainNavBtn, activeMainTab === 'revenue' && styles.mainNavBtnActive]}
                        onPress={() => setActiveMainTab('revenue')}
                        activeOpacity={0.8}
                    >
                        <Ionicons
                            name="wallet-outline"
                            size={16}
                            color={activeMainTab === 'revenue' ? '#006b2c' : '#64748b'}
                        />
                        <Text style={[styles.mainNavText, activeMainTab === 'revenue' && styles.mainNavTextActive]}>
                            Tổng quan doanh thu
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.mainNavBtn, activeMainTab === 'maintenance' && styles.mainNavBtnActive]}
                        onPress={() => setActiveMainTab('maintenance')}
                        activeOpacity={0.8}
                    >
                        <Ionicons
                            name="construct-outline"
                            size={16}
                            color={activeMainTab === 'maintenance' ? '#b91c1c' : '#64748b'}
                        />
                        <Text style={[styles.mainNavText, activeMainTab === 'maintenance' && { color: '#b91c1c', fontWeight: '800' }]}>
                            Chi phí bảo trì
                        </Text>
                    </TouchableOpacity>
                </View>

                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#006b2c']} />}
                >
                    {activeMainTab === 'revenue' ? (
                        /* ══════════════ TAB 1: TỔNG QUAN DOANH THU ══════════════ */
                        <>
                            {/* Thanh bộ lọc Chọn Sân bóng & Chọn Ngày xem doanh thu (Đồng bộ 100% với Web) */}
                            <View style={styles.filterTopBar}>
                                {/* Nút 1: Chọn sân bóng */}
                                <TouchableOpacity
                                    style={[styles.filterSelectorBtn, selectedField !== 'all' && styles.filterSelectorBtnActive]}
                                    onPress={() => setFieldModalVisible(true)}
                                    activeOpacity={0.8}
                                >
                                    <Ionicons
                                        name="football-outline"
                                        size={14}
                                        color={selectedField !== 'all' ? '#006b2c' : '#475569'}
                                    />
                                    <Text style={[styles.filterSelectorText, selectedField !== 'all' && styles.filterSelectorTextActive]} numberOfLines={1}>
                                        {selectedFieldObj ? selectedFieldObj.field_name : 'Tất cả sân bóng'}
                                    </Text>
                                    <Ionicons
                                        name="chevron-down"
                                        size={13}
                                        color={selectedField !== 'all' ? '#006b2c' : '#94a3b8'}
                                    />
                                </TouchableOpacity>

                                {/* Nút 2: Chọn ngày xem doanh thu (Hiển thị 7 ngày gần nhất) */}
                                <TouchableOpacity
                                    style={[styles.filterSelectorBtn, selectedSpecificDate && styles.filterSelectorBtnActive]}
                                    onPress={() => setDateModalVisible(true)}
                                    activeOpacity={0.8}
                                >
                                    <Ionicons
                                        name="calendar-outline"
                                        size={14}
                                        color={selectedSpecificDate ? '#006b2c' : '#475569'}
                                    />
                                    <Text style={[styles.filterSelectorText, selectedSpecificDate && styles.filterSelectorTextActive]} numberOfLines={1}>
                                        {selectedSpecificDate
                                            ? (selectedDateObj ? selectedDateObj.shortLabel : formatDateVN(selectedSpecificDate))
                                            : (pastDatesList[0]?.shortLabel || 'Hôm nay')}
                                    </Text>
                                    <Ionicons
                                        name="chevron-down"
                                        size={13}
                                        color={selectedSpecificDate ? '#006b2c' : '#94a3b8'}
                                    />
                                </TouchableOpacity>
                            </View>

                            {/* Bộ lọc kỳ thời gian (Mặc định: Hôm nay) */}
                            <View style={styles.periodRow}>
                                {[
                                    { key: 'today', label: 'HÔM NAY' },
                                    { key: 'week', label: 'TUẦN NÀY' },
                                    { key: 'month', label: 'THÁNG NÀY' },
                                    { key: 'year', label: 'NĂM NAY' },
                                    { key: 'all', label: 'TẤT CẢ' },
                                ].map((t) => {
                                    const isSel = selectedPeriod === t.key && !selectedSpecificDate;
                                    return (
                                        <TouchableOpacity
                                            key={t.key}
                                            style={[styles.periodBtn, isSel && styles.periodBtnActive]}
                                            onPress={() => {
                                                setSelectedPeriod(t.key);
                                                setSelectedSpecificDate(null);
                                            }}
                                            activeOpacity={0.8}
                                        >
                                            <Text style={[styles.periodBtnText, isSel && styles.periodBtnTextActive]}>
                                                {t.label}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            {/* 3 Thẻ Summary Cards (Tối ưu 2 hàng gọn gàng) */}
                            {/* Hàng 1: Doanh thu thực tế theo kỳ (Hero Card gọn) */}
                            <View style={styles.cardActualCompact}>
                                <View style={styles.cardHeader}>
                                    <View style={styles.cardIconWrapWhite}>
                                        <Ionicons name="wallet" size={16} color="#ffffff" />
                                    </View>
                                    <View style={styles.cardBadgeWhite}>
                                        <Text style={styles.cardBadgeWhiteText}>{periodBadge}</Text>
                                    </View>
                                </View>
                                <Text style={styles.cardLabelWhite}>{periodLabel}</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 2 }}>
                                    <Text style={styles.cardValueWhite}>
                                        {formatCurrency(activeSummary.total_revenue)} <Text style={styles.unitWhite}>đ</Text>
                                    </Text>
                                    <Text style={styles.subTagInline}>
                                        Hôm nay: {formatCurrency(analytics?.summary?.today_revenue || 0)} đ
                                    </Text>
                                </View>
                            </View>

                            {/* Hàng 2: Doanh thu tháng này & Giá trị TB đơn (2 ô chia đôi cạnh nhau) */}
                            <View style={styles.twoColsRow}>
                                {/* Ô 2: Doanh thu tháng này */}
                                <View style={styles.halfCard}>
                                    <View style={styles.cardHeader}>
                                        <View style={[styles.cardIconWrapSmall, { backgroundColor: '#dbeafe' }]}>
                                            <Ionicons name="calendar-outline" size={15} color="#2563eb" />
                                        </View>
                                        <View style={[styles.growthBadgeSmall, { backgroundColor: isPositiveGrowth ? '#dcfce7' : '#fee2e2' }]}>
                                            <Text style={[styles.growthBadgeTextSmall, { color: isPositiveGrowth ? '#16a34a' : '#dc2626' }]}>
                                                {isPositiveGrowth ? `+${analytics?.summary?.growth_pct ?? 0}%` : `${analytics?.summary?.growth_pct ?? 0}%`}
                                            </Text>
                                        </View>
                                    </View>
                                    <Text style={styles.halfCardLabel}>Tháng này</Text>
                                    <Text style={styles.halfCardValue}>
                                        {formatCurrency(analytics?.summary?.this_month_revenue || 0)} <Text style={styles.halfCardUnit}>đ</Text>
                                    </Text>
                                    <Text style={styles.halfCardSub} numberOfLines={1}>
                                        Trước: {formatCurrency(analytics?.summary?.last_month_revenue || 0)} đ
                                    </Text>
                                </View>

                                {/* Ô 3: Giá trị trung bình đơn & Lượt đặt */}
                                <View style={styles.halfCard}>
                                    <View style={styles.cardHeader}>
                                        <View style={[styles.cardIconWrapSmall, { backgroundColor: '#fef3c7' }]}>
                                            <Ionicons name="receipt-outline" size={15} color="#d97706" />
                                        </View>
                                        <View style={[styles.growthBadgeSmall, { backgroundColor: '#fef3c7' }]}>
                                            <Text style={[styles.growthBadgeTextSmall, { color: '#d97706' }]}>
                                                {activeSummary.successful_orders || 0} đơn
                                            </Text>
                                        </View>
                                    </View>
                                    <Text style={styles.halfCardLabel}>Giá trị TB đơn</Text>
                                    <Text style={styles.halfCardValue}>
                                        {formatCurrency(activeSummary.avg_order_value || 0)} <Text style={styles.halfCardUnit}>đ</Text>
                                    </Text>
                                    <Text style={styles.halfCardSub} numberOfLines={1}>
                                        Tổng: {activeSummary.total_orders || 0} • Hủy: {activeSummary.cancelled_orders || 0}
                                    </Text>
                                </View>
                            </View>

                            {/* Biểu đồ xu hướng tháng (Đầy đủ 12 tháng, cột hiển thị rõ nét, không bị ẩn hay sụp layout) */}
                            <View style={styles.chartCard}>
                                <View style={styles.chartHeader}>
                                    <View>
                                        <Text style={styles.chartTitle}>Xu hướng doanh thu theo tháng</Text>
                                        <Text style={styles.chartSubtitle}>Doanh thu thực tế từng tháng trong năm {selectedYear}</Text>
                                    </View>
                                    <View style={styles.yearBadge}>
                                        <Text style={styles.yearBadgeText}>Năm {selectedYear}</Text>
                                    </View>
                                </View>

                                <View style={styles.barChartRow}>
                                    {monthlyStatsData.map((m) => {
                                        const hasRev = Number(m.revenue) > 0;
                                        return (
                                            <View key={m.label || m.month} style={styles.barCol}>
                                                {/* Nhãn giá trị phía trên cột */}
                                                <View style={styles.barValContainer}>
                                                    {hasRev ? (
                                                        <View style={styles.barValBadge}>
                                                            <Text style={styles.barValText} numberOfLines={1}>
                                                                {m.revenue >= 1000000 ? `${(m.revenue / 1000000).toFixed(1)}M` : `${Math.round(m.revenue / 1000)}k`}
                                                            </Text>
                                                        </View>
                                                    ) : null}
                                                </View>

                                                {/* Trụ cột biểu đồ chuẩn kích thước 1 màn hình */}
                                                <View style={styles.barTrack}>
                                                    <View
                                                        style={[
                                                            styles.barFill,
                                                            {
                                                                height: m.barHeightPx,
                                                                backgroundColor: m.isCurrent
                                                                    ? '#006b2c'
                                                                    : hasRev
                                                                    ? '#16a34a'
                                                                    : m.isFuture
                                                                    ? '#f8fafc'
                                                                    : '#e2e8f0',
                                                                borderWidth: m.isFuture ? 1 : 0,
                                                                borderColor: '#cbd5e1',
                                                            }
                                                        ]}
                                                    />
                                                </View>

                                                {/* Nhãn tháng */}
                                                <Text style={[styles.barLabel, m.isCurrent && styles.barLabelActive]}>
                                                    {m.label}
                                                </Text>
                                                {m.isCurrent && <View style={styles.currentMonthDot} />}
                                            </View>
                                        );
                                    })}
                                </View>
                            </View>

                            {/* Cơ cấu loại sân */}
                            {analytics?.donut_segments && analytics.donut_segments.length > 0 && (
                                <View style={styles.chartCard}>
                                    <Text style={styles.chartTitle}>Cơ cấu loại sân</Text>
                                    <Text style={styles.chartSubtitle}>Tỷ lệ đóng góp doanh thu theo quy mô sân</Text>
                                    <View style={{ marginTop: 12, gap: 8 }}>
                                        {analytics.donut_segments.map((seg) => (
                                            <View key={seg.label} style={styles.segmentRow}>
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                    <View style={[styles.dot, { backgroundColor: seg.color || '#16a34a' }]} />
                                                    <Text style={styles.segmentLabel}>{seg.label}</Text>
                                                </View>
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                    <Text style={styles.segmentAmount}>{formatCurrency(seg.revenue)} đ</Text>
                                                    <Text style={styles.segmentPct}>({seg.pct})</Text>
                                                </View>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            )}

                            {/* Danh sách Giao Dịch & Hóa Đơn (Chuẩn 100% theo bản Web) */}
                            <View style={styles.txSection}>
                                <View style={styles.txSectionHeader}>
                                    <View>
                                        <Text style={styles.txSectionTitle}>Lịch sử giao dịch & Hóa đơn ({filteredTx.length})</Text>
                                        <Text style={styles.txSectionSub}>Danh sách đơn đặt sân và thanh toán thực tế trong hệ thống</Text>
                                    </View>
                                </View>

                                {/* Lọc nhanh theo Trạng thái (Tất cả, Đã hoàn thành, Đã xác nhận, Chờ xử lý, Đã hủy) */}
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusFilterScroll}>
                                    {[
                                        { key: 'all', label: 'Tất cả' },
                                        { key: 'success', label: 'Đã hoàn thành' },
                                        { key: 'info', label: 'Đã xác nhận' },
                                        { key: 'pending', label: 'Chờ xử lý' },
                                        { key: 'cancelled', label: 'Đã hủy' },
                                    ].map((st) => (
                                        <TouchableOpacity
                                            key={st.key}
                                            style={[styles.statusFilterBtn, statusFilter === st.key && styles.statusFilterBtnActive]}
                                            onPress={() => setStatusFilter(st.key)}
                                        >
                                            <Text style={[styles.statusFilterBtnText, statusFilter === st.key && styles.statusFilterBtnTextActive]}>
                                                {st.label}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>

                                {/* Ô tìm kiếm giao dịch */}
                                <View style={styles.txSearchWrapper}>
                                    <Ionicons name="search" size={16} color="#94a3b8" />
                                    <TextInput
                                        style={styles.txSearchInput}
                                        placeholder="Tìm mã đơn, tên khách, số điện thoại, sân..."
                                        placeholderTextColor="#94a3b8"
                                        value={searchQuery}
                                        onChangeText={setSearchQuery}
                                    />
                                    {searchQuery.length > 0 && (
                                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                                            <Ionicons name="close-circle" size={16} color="#94a3b8" />
                                        </TouchableOpacity>
                                    )}
                                </View>

                                {loading ? (
                                    <ActivityIndicator color="#006b2c" style={{ paddingVertical: 30 }} />
                                ) : filteredTx.length === 0 ? (
                                    <View style={styles.emptyBox}>
                                        <Ionicons name="receipt-outline" size={38} color="#94a3b8" />
                                        <Text style={styles.emptyText}>Không tìm thấy giao dịch nào phù hợp với bộ lọc</Text>
                                    </View>
                                ) : (
                                    filteredTx.map((t, idx) => {
                                        const price = Number(t.price || 0);
                                        const isSuccess = t.status_class === 'success';
                                        const isInfo = t.status_class === 'info';
                                        const isCancelled = t.status_class === 'cancelled';

                                        const statusBadgeBg = isSuccess
                                            ? '#dcfce7'
                                            : isInfo
                                            ? '#e0f2fe'
                                            : isCancelled
                                            ? '#fee2e2'
                                            : '#fef3c7';

                                        const statusBadgeColor = isSuccess
                                            ? '#15803d'
                                            : isInfo
                                            ? '#0284c7'
                                            : isCancelled
                                            ? '#dc2626'
                                            : '#b45309';

                                        return (
                                            <View key={t.id + t.date + idx} style={styles.txRow}>
                                                <View style={[styles.txIconBox, { backgroundColor: statusBadgeBg }]}>
                                                    <Ionicons
                                                        name={isSuccess ? 'checkmark-circle' : isInfo ? 'time' : isCancelled ? 'close-circle' : 'hourglass'}
                                                        size={18}
                                                        color={statusBadgeColor}
                                                    />
                                                </View>

                                                <View style={{ flex: 1, marginLeft: 10 }}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                        <Text style={styles.txCode}>#{t.id}</Text>
                                                        <View style={styles.methodTag}>
                                                            <Text style={styles.methodTagText}>{t.payment_method}</Text>
                                                        </View>
                                                    </View>

                                                    <Text style={styles.txCustomer} numberOfLines={1}>
                                                        {t.name} {t.phone ? `(${t.phone})` : ''}
                                                    </Text>

                                                    <Text style={styles.txFieldText} numberOfLines={1}>
                                                        🏟️ {t.field}
                                                    </Text>

                                                    <Text style={styles.txDate}>
                                                        🕒 {t.date}
                                                    </Text>
                                                </View>

                                                <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
                                                    <Text style={[styles.txAmount, { color: isSuccess ? '#006b2c' : '#111827' }]}>
                                                        +{formatCurrency(price)} đ
                                                    </Text>
                                                    {Number(t.discount) > 0 && (
                                                        <Text style={styles.txDiscount}>
                                                            (-{formatCurrency(t.discount)}đ)
                                                        </Text>
                                                    )}
                                                    <View style={[styles.statusBadge, { backgroundColor: statusBadgeBg }]}>
                                                        <Text style={[styles.statusBadgeText, { color: statusBadgeColor }]}>
                                                            {t.status_label}
                                                        </Text>
                                                    </View>
                                                </View>
                                            </View>
                                        );
                                    })
                                )}
                            </View>
                        </>
                    ) : (
                        /* ══════════════ TAB 2: CHI PHÍ BẢO TRÌ ══════════════ */
                        <>
                            {/* 3 Thẻ Thông Kê Chi Phí Bảo Trì Chia 2 Hàng (Đồng bộ chuẩn 100% với layout Trang Tổng Doanh Thu) */}
                            {/* Hàng 1: Tổng chi phí bảo trì thực tế (Hero Card màu đỏ đô sang trọng) */}
                            <View style={styles.cardMaintHero}>
                                <View style={styles.cardHeader}>
                                    <View style={styles.cardIconWrapWhiteRed}>
                                        <Ionicons name="construct" size={16} color="#ffffff" />
                                    </View>
                                    <View style={styles.cardBadgeWhiteRed}>
                                        <Text style={styles.cardBadgeWhiteRedText}>Hồ sơ thực tế</Text>
                                    </View>
                                </View>
                                <Text style={styles.cardLabelWhiteRed}>Tổng chi phí bảo trì thực tế</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 2 }}>
                                    <Text style={styles.cardValueWhiteRed}>
                                        {formatCurrency(maintStats.actualCost)} <Text style={styles.unitWhiteRed}>đ</Text>
                                    </Text>
                                    <Text style={styles.subTagInlineRed}>
                                        Đã nghiệm thu: {maintStats.doneCount} phiếu
                                    </Text>
                                </View>
                            </View>

                            {/* Hàng 2: Tình trạng cần sửa & Tỷ lệ trên doanh thu (2 ô chia đôi 50% - 50%) */}
                            <View style={styles.twoColsRow}>
                                {/* Ô 1: Phiếu sự cố cần sửa */}
                                <View style={styles.halfCard}>
                                    <View style={styles.cardHeader}>
                                        <View style={[styles.cardIconWrapSmall, { backgroundColor: '#fee2e2' }]}>
                                            <Ionicons name="alert-circle-outline" size={15} color="#dc2626" />
                                        </View>
                                        <View style={[styles.growthBadgeSmall, { backgroundColor: '#fee2e2' }]}>
                                            <Text style={[styles.growthBadgeTextSmall, { color: '#dc2626' }]}>
                                                {maintStats.activeCount} cần sửa
                                            </Text>
                                        </View>
                                    </View>
                                    <Text style={styles.halfCardLabel}>Tình trạng sự cố</Text>
                                    <Text style={styles.halfCardValue}>
                                        {maintStats.activeCount} <Text style={styles.halfCardUnit}>/ {maintIssues.length} phiếu</Text>
                                    </Text>
                                    <Text style={styles.halfCardSub} numberOfLines={1}>
                                        {maintStats.doneCount} đã sửa • {maintStats.activeCount} chờ xử lý
                                    </Text>
                                </View>

                                {/* Ô 2: Tỷ lệ chi phí bảo trì / Doanh thu */}
                                <View style={styles.halfCard}>
                                    <View style={styles.cardHeader}>
                                        <View style={[styles.cardIconWrapSmall, { backgroundColor: '#dcfce7' }]}>
                                            <Ionicons name="pie-chart-outline" size={15} color="#16a34a" />
                                        </View>
                                        <View style={[styles.growthBadgeSmall, { backgroundColor: '#dcfce7' }]}>
                                            <Text style={[styles.growthBadgeTextSmall, { color: '#16a34a' }]}>
                                                An toàn
                                            </Text>
                                        </View>
                                    </View>
                                    <Text style={styles.halfCardLabel}>Tỷ lệ / Doanh thu</Text>
                                    <Text style={[styles.halfCardValue, { color: '#16a34a' }]}>
                                        {maintStats.costRatio}%
                                    </Text>
                                    <Text style={styles.halfCardSub} numberOfLines={1}>
                                        Doanh thu: {formatCurrency(maintStats.totalRevenue)} đ
                                    </Text>
                                </View>
                            </View>

                            {/* Danh sách phiếu bảo trì & chi phí (Thiết kế dạng Thẻ Ô Card Đẹp, Đầy Đủ Thông Tin Cốt Lõi) */}
                            <View style={styles.txSection}>
                                <View style={styles.txSectionHeader}>
                                    <View>
                                        <Text style={styles.txSectionTitle}>Thông tin bảo trì & Chi phí ({maintIssues.length})</Text>
                                        <Text style={styles.txSectionSub}>Hồ sơ sự cố, hạng mục thiết bị và chi phí thực tế tại các sân</Text>
                                    </View>
                                </View>

                                {maintIssues.length === 0 ? (
                                    <View style={styles.emptyBox}>
                                        <Ionicons name="construct-outline" size={38} color="#94a3b8" />
                                        <Text style={styles.emptyText}>Chưa có phiếu bảo trì nào được ghi nhận</Text>
                                    </View>
                                ) : (
                                    maintIssues.map((item, idx) => {
                                        const actCost = parseFloat(item.cost || item.actual_cost || 0);
                                        const isDone = item.status === 'done' || item.status === 'resolved';
                                        const isFixing = item.status === 'fixing';
                                        const { fieldShort, shortIssue, shortCode, category } = getCleanIssueInfo(item);
                                        const isUrgent = item.priority === 'Khẩn cấp' || item.priority === 'Cao';

                                        return (
                                            <View key={item.id || idx} style={styles.maintCardItem}>
                                                {/* Dòng 1: Mã phiếu, Hạng mục thiết bị & Badge Trạng thái */}
                                                <View style={styles.maintCardHeaderRow}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                        <View style={styles.maintCodeBadge}>
                                                            <Text style={styles.maintCodeText}>#{shortCode}</Text>
                                                        </View>
                                                        <View style={styles.maintCatBadge}>
                                                            <Text style={styles.maintCatText}>{category}</Text>
                                                        </View>
                                                    </View>

                                                    <View style={[styles.maintRowBadge, { backgroundColor: isDone ? '#dcfce7' : isFixing ? '#fef3c7' : '#fee2e2' }]}>
                                                        <Ionicons
                                                            name={isDone ? 'checkmark-circle' : isFixing ? 'construct' : 'alert-circle'}
                                                            size={11}
                                                            color={isDone ? '#15803d' : isFixing ? '#b45309' : '#dc2626'}
                                                        />
                                                        <Text style={[styles.maintRowBadgeText, { color: isDone ? '#15803d' : isFixing ? '#b45309' : '#dc2626' }]}>
                                                            {isDone ? 'Đã sửa xong' : isFixing ? 'Đang sửa' : 'Chờ xử lý'}
                                                        </Text>
                                                    </View>
                                                </View>

                                                {/* Dòng 2: Tên sân bóng & Chi phí thực tế */}
                                                <View style={styles.maintCardMidRow}>
                                                    <Text style={styles.maintCardFieldTitle} numberOfLines={1}>
                                                        🏟️ {fieldShort}
                                                    </Text>
                                                    <Text style={[styles.maintCardCostVal, { color: actCost > 0 ? '#b91c1c' : '#64748b' }]}>
                                                        {actCost > 0 ? `${formatCurrency(actCost)} đ` : '0 đ'}
                                                    </Text>
                                                </View>

                                                {/* Dòng 3: Nội dung sự cố chi tiết */}
                                                <Text style={styles.maintCardIssueDesc} numberOfLines={2}>
                                                    {shortIssue}
                                                </Text>

                                                {/* Dòng 4: Mức độ ưu tiên & Thời gian */}
                                                <View style={styles.maintCardFooterRow}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                                        <View style={[styles.priorityDot, { backgroundColor: isUrgent ? '#ef4444' : '#64748b' }]} />
                                                        <Text style={[styles.priorityText, isUrgent && { color: '#dc2626', fontWeight: '700' }]}>
                                                            {item.priority ? `Ưu tiên: ${item.priority}` : 'Mức độ: Bình thường'}
                                                        </Text>
                                                    </View>
                                                    <Text style={styles.maintDateText}>
                                                        🕒 {formatDateVN(item.createdAt || item.created_at) || 'Hôm nay'}
                                                    </Text>
                                                </View>
                                            </View>
                                        );
                                    })
                                )}
                            </View>
                        </>
                    )}
                    <View style={{ height: 80 }} />
                </ScrollView>

                {/* Modal Chọn Sân bóng (Đồng bộ chuẩn bản Web) */}
                <Modal
                    visible={fieldModalVisible}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setFieldModalVisible(false)}
                >
                    <TouchableOpacity
                        style={styles.modalOverlay}
                        activeOpacity={1}
                        onPress={() => setFieldModalVisible(false)}
                    >
                        <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
                            <View style={styles.modalHeader}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                    <View style={[styles.modalHeaderIcon, { backgroundColor: '#dcfce7' }]}>
                                        <Ionicons name="football" size={18} color="#006b2c" />
                                    </View>
                                    <View>
                                        <Text style={styles.modalTitle}>Chọn sân bóng xem doanh thu</Text>
                                        <Text style={styles.modalSubtitle}>Xem doanh thu từng sân hoặc tất cả cụm sân</Text>
                                    </View>
                                </View>
                                <TouchableOpacity onPress={() => setFieldModalVisible(false)} style={styles.modalCloseBtn}>
                                    <Ionicons name="close" size={20} color="#64748b" />
                                </TouchableOpacity>
                            </View>

                            <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
                                {/* Mục Tất cả sân bóng */}
                                <TouchableOpacity
                                    style={[styles.modalOptionItem, selectedField === 'all' && styles.modalOptionItemActive]}
                                    onPress={() => {
                                        setSelectedField('all');
                                        setFieldModalVisible(false);
                                    }}
                                >
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                        <Ionicons
                                            name="apps"
                                            size={18}
                                            color={selectedField === 'all' ? '#006b2c' : '#64748b'}
                                        />
                                        <Text style={[styles.modalOptionText, selectedField === 'all' && styles.modalOptionTextActive]}>
                                            Tất cả sân bóng
                                        </Text>
                                    </View>
                                    {selectedField === 'all' && (
                                        <Ionicons name="checkmark-circle" size={18} color="#006b2c" />
                                    )}
                                </TouchableOpacity>

                                {/* Danh sách từng sân cụ thể tải từ hệ thống */}
                                {fieldsList.map((f, fIdx) => {
                                    const isSel = selectedField !== 'all' && (String(selectedField) === String(f.id) || selectedField === f.field_name);
                                    return (
                                        <TouchableOpacity
                                            key={f.id || f.field_name || fIdx}
                                            style={[styles.modalOptionItem, isSel && styles.modalOptionItemActive]}
                                            onPress={() => {
                                                setSelectedField(f.id || f.field_name);
                                                setFieldModalVisible(false);
                                            }}
                                        >
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                                                <Ionicons
                                                    name="football-outline"
                                                    size={18}
                                                    color={isSel ? '#006b2c' : '#64748b'}
                                                />
                                                <Text style={[styles.modalOptionText, isSel && styles.modalOptionTextActive]} numberOfLines={1}>
                                                    {f.field_name}
                                                </Text>
                                            </View>
                                            {isSel && (
                                                <Ionicons name="checkmark-circle" size={18} color="#006b2c" />
                                            )}
                                        </TouchableOpacity>
                                    );
                                })}
                            </ScrollView>
                        </View>
                    </TouchableOpacity>
                </Modal>

                {/* Modal Chọn Ngày xem doanh thu (7 ngày gần nhất - Chuẩn theo bản Web) */}
                <Modal
                    visible={dateModalVisible}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setDateModalVisible(false)}
                >
                    <TouchableOpacity
                        style={styles.modalOverlay}
                        activeOpacity={1}
                        onPress={() => setDateModalVisible(false)}
                    >
                        <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
                            <View style={styles.modalHeader}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                    <View style={[styles.modalHeaderIcon, { backgroundColor: '#e0f2fe' }]}>
                                        <Ionicons name="calendar" size={18} color="#0284c7" />
                                    </View>
                                    <View>
                                        <Text style={styles.modalTitle}>Chọn ngày xem doanh thu</Text>
                                        <Text style={styles.modalSubtitle}>Danh sách 7 ngày gần nhất trong hệ thống</Text>
                                    </View>
                                </View>
                                <TouchableOpacity onPress={() => setDateModalVisible(false)} style={styles.modalCloseBtn}>
                                    <Ionicons name="close" size={20} color="#64748b" />
                                </TouchableOpacity>
                            </View>

                            <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
                                {pastDatesList.map((item, idx) => {
                                    const isSel = selectedSpecificDate === item.iso;
                                    return (
                                        <TouchableOpacity
                                            key={item.iso}
                                            style={[styles.modalOptionItem, isSel && styles.modalOptionItemActive]}
                                            onPress={() => {
                                                setSelectedSpecificDate(item.iso);
                                                setSelectedPeriod('custom_date');
                                                if (Number(item.year) !== selectedYear) {
                                                    setSelectedYear(Number(item.year));
                                                }
                                                setDateModalVisible(false);
                                            }}
                                        >
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                                <View style={[styles.dateNumberBox, isSel && { backgroundColor: '#006b2c' }]}>
                                                    <Text style={[styles.dateNumberDay, isSel && { color: '#ffffff' }]}>
                                                        {item.day}
                                                    </Text>
                                                    <Text style={[styles.dateNumberMonth, isSel && { color: '#dcfce7' }]}>
                                                        T{Number(item.month)}
                                                    </Text>
                                                </View>
                                                <View>
                                                    <Text style={[styles.modalOptionText, isSel && styles.modalOptionTextActive]}>
                                                        {item.label}
                                                    </Text>
                                                    <Text style={styles.modalOptionSub}>
                                                        {idx === 0 ? 'Hôm nay' : idx === 1 ? 'Hôm qua' : `${idx} ngày trước`}
                                                    </Text>
                                                </View>
                                            </View>
                                            {isSel && (
                                                <Ionicons name="checkmark-circle" size={18} color="#006b2c" />
                                            )}
                                        </TouchableOpacity>
                                    );
                                })}

                                {/* Nút Xóa lọc ngày cụ thể nếu đang chọn */}
                                {selectedSpecificDate && (
                                    <TouchableOpacity
                                        style={styles.modalClearBtn}
                                        onPress={() => {
                                            setSelectedSpecificDate(null);
                                            setSelectedPeriod('today');
                                            setDateModalVisible(false);
                                        }}
                                    >
                                        <Ionicons name="refresh" size={15} color="#dc2626" />
                                        <Text style={styles.modalClearBtnText}>Quay lại xem theo kỳ (Hôm nay)</Text>
                                    </TouchableOpacity>
                                )}
                            </ScrollView>
                        </View>
                    </TouchableOpacity>
                </Modal>

                {/* Bottom App Navigation Bar (Only for Management Roles) */}
                {isManagementRole(user?.role) && <AdminBottomNav activeTab="revenue" navigation={navigation} />}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#f8fafc',
    },
    responsiveContainer: {
        flex: 1,
        maxWidth: 768,
        width: '100%',
        alignSelf: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 10,
        backgroundColor: '#ffffff',
        borderBottomWidth: 1,
        borderColor: '#e2e8f0',
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    backButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#f1f5f9',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
    },
    brandIconBox: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#006b2c',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: '#0f172a',
    },
    headerSubtitle: {
        fontSize: 10,
        fontWeight: '700',
        color: '#64748b',
        letterSpacing: 0.4,
        marginTop: 1,
    },
    refreshBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#f0fdf4',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#bbf7d0',
    },
    mainNavTabs: {
        flexDirection: 'row',
        backgroundColor: '#ffffff',
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 8,
        borderBottomWidth: 1,
        borderColor: '#e2e8f0',
        gap: 8,
    },
    mainNavBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        borderRadius: 10,
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        gap: 6,
    },
    mainNavBtnActive: {
        backgroundColor: '#f0fdf4',
        borderColor: '#006b2c',
    },
    mainNavText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#64748b',
    },
    mainNavTextActive: {
        color: '#006b2c',
        fontWeight: '800',
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 100,
    },
    filterTopBar: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 10,
    },
    filterSelectorBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 8,
        gap: 6,
    },
    filterSelectorBtnActive: {
        borderColor: '#006b2c',
        backgroundColor: '#f0fdf4',
    },
    filterSelectorText: {
        flex: 1,
        fontSize: 11,
        fontWeight: '700',
        color: '#475569',
    },
    filterSelectorTextActive: {
        color: '#006b2c',
        fontWeight: '800',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalCard: {
        width: '100%',
        maxWidth: 420,
        maxHeight: '85%',
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 16,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 6,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderColor: '#f1f5f9',
        marginBottom: 10,
    },
    modalHeaderIcon: {
        width: 34,
        height: 34,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modalTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: '#0f172a',
    },
    modalSubtitle: {
        fontSize: 10,
        color: '#64748b',
        marginTop: 1,
    },
    modalCloseBtn: {
        padding: 4,
    },
    modalOptionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        paddingHorizontal: 10,
        borderRadius: 10,
        marginBottom: 4,
    },
    modalOptionItemActive: {
        backgroundColor: '#f0fdf4',
    },
    modalOptionText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#334155',
    },
    modalOptionTextActive: {
        color: '#006b2c',
        fontWeight: '800',
    },
    modalOptionSub: {
        fontSize: 9,
        color: '#94a3b8',
        marginTop: 1,
    },
    dateNumberBox: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: '#f1f5f9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    dateNumberDay: {
        fontSize: 12,
        fontWeight: '800',
        color: '#0f172a',
        lineHeight: 14,
    },
    dateNumberMonth: {
        fontSize: 8,
        fontWeight: '700',
        color: '#64748b',
        lineHeight: 10,
    },
    modalClearBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        marginTop: 6,
        borderTopWidth: 1,
        borderColor: '#f1f5f9',
        gap: 6,
    },
    modalClearBtnText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#dc2626',
    },
    periodRow: {
        flexDirection: 'row',
        backgroundColor: '#e2e8f0',
        borderRadius: 12,
        padding: 3,
        marginBottom: 14,
    },
    periodBtn: {
        flex: 1,
        paddingVertical: 7,
        alignItems: 'center',
        borderRadius: 9,
    },
    periodBtnActive: {
        backgroundColor: '#ffffff',
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 2,
        elevation: 1,
    },
    periodBtnText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#64748b',
    },
    periodBtnTextActive: {
        color: '#006b2c',
        fontWeight: '800',
    },
    cardActualCompact: {
        backgroundColor: '#006b2c',
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginBottom: 8,
        shadowColor: '#006b2c',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 2,
    },
    cardMaintHero: {
        backgroundColor: '#b91c1c',
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginBottom: 8,
        shadowColor: '#b91c1c',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 2,
    },
    cardIconWrapWhiteRed: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardBadgeWhiteRed: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    cardBadgeWhiteRedText: {
        color: '#ffffff',
        fontSize: 11,
        fontWeight: '700',
    },
    cardLabelWhiteRed: {
        color: '#fee2e2',
        fontSize: 12,
        fontWeight: '600',
        marginTop: 10,
    },
    cardValueWhiteRed: {
        color: '#ffffff',
        fontSize: 26,
        fontWeight: '900',
        marginTop: 2,
    },
    unitWhiteRed: {
        fontSize: 14,
        fontWeight: '600',
        color: '#fecaca',
    },
    subTagInlineRed: {
        color: '#fee2e2',
        fontSize: 11,
        fontWeight: '600',
    },
    subTagInline: {
        color: '#bbf7d0',
        fontSize: 11,
        fontWeight: '600',
    },
    twoColsRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
    },
    halfCard: {
        flex: 1,
        backgroundColor: '#ffffff',
        borderRadius: 14,
        padding: 12,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    cardIconWrapSmall: {
        width: 26,
        height: 26,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    growthBadgeSmall: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    growthBadgeTextSmall: {
        fontSize: 10,
        fontWeight: '800',
    },
    halfCardLabel: {
        color: '#64748b',
        fontSize: 11,
        fontWeight: '600',
        marginTop: 6,
    },
    halfCardValue: {
        color: '#0f172a',
        fontSize: 17,
        fontWeight: '900',
        marginTop: 1,
    },
    halfCardUnit: {
        fontSize: 11,
        fontWeight: '600',
        color: '#64748b',
    },
    halfCardSub: {
        color: '#94a3b8',
        fontSize: 10,
        marginTop: 4,
    },
    yearBadge: {
        backgroundColor: '#f1f5f9',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    yearBadgeText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#475569',
    },
    barValContainer: {
        height: 14,
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginBottom: 2,
    },
    maintSummaryRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
    },
    maintMiniCard: {
        flex: 1,
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 8,
        borderWidth: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 2,
        elevation: 1,
    },
    maintMiniCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 3,
    },
    maintMiniCardLabel: {
        fontSize: 10,
        fontWeight: '700',
    },
    maintMiniCardVal: {
        fontSize: 13,
        fontWeight: '900',
    },
    maintCardItem: {
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 12,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
    },
    maintCardHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    maintCodeBadge: {
        backgroundColor: '#f1f5f9',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    maintCodeText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#475569',
    },
    maintCatBadge: {
        backgroundColor: '#e0f2fe',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    maintCatText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#0369a1',
    },
    maintCardMidRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 3,
    },
    maintCardFieldTitle: {
        fontSize: 13,
        fontWeight: '800',
        color: '#0f172a',
        flex: 1,
        marginRight: 8,
    },
    maintCardCostVal: {
        fontSize: 13,
        fontWeight: '800',
    },
    maintCardIssueDesc: {
        fontSize: 11,
        color: '#475569',
        lineHeight: 16,
        marginBottom: 8,
    },
    maintCardFooterRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderColor: '#f1f5f9',
        paddingTop: 8,
    },
    priorityDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    priorityText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#64748b',
    },
    maintDateText: {
        fontSize: 10,
        color: '#94a3b8',
    },
    maintRowBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    maintRowBadgeText: {
        fontSize: 9,
        fontWeight: '700',
    },
    cardActual: {
        backgroundColor: '#006b2c',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#006b2c',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
        elevation: 3,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    cardIconWrapWhite: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardBadgeWhite: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    cardBadgeWhiteText: {
        color: '#ffffff',
        fontSize: 11,
        fontWeight: '700',
    },
    cardLabelWhite: {
        color: '#dcfce7',
        fontSize: 12,
        fontWeight: '600',
        marginTop: 10,
    },
    cardValueWhite: {
        color: '#ffffff',
        fontSize: 26,
        fontWeight: '900',
        marginTop: 2,
    },
    unitWhite: {
        fontSize: 14,
        fontWeight: '600',
        color: '#bbf7d0',
    },
    subTagWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        paddingTop: 8,
        borderTopWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.15)',
        gap: 4,
    },
    subTagText: {
        color: '#dcfce7',
        fontSize: 11,
        fontWeight: '600',
    },
    cardWhite: {
        backgroundColor: '#ffffff',
        borderRadius: 14,
        padding: 14,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    cardIconWrap: {
        width: 32,
        height: 32,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    growthBadge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    growthBadgeText: {
        fontSize: 11,
        fontWeight: '800',
    },
    cardLabel: {
        color: '#64748b',
        fontSize: 12,
        fontWeight: '600',
        marginTop: 10,
    },
    cardValue: {
        color: '#0f172a',
        fontSize: 22,
        fontWeight: '900',
        marginTop: 2,
    },
    unit: {
        fontSize: 13,
        fontWeight: '600',
        color: '#64748b',
    },
    cardItalic: {
        color: '#64748b',
        fontSize: 11,
        marginTop: 6,
    },
    chartCard: {
        backgroundColor: '#ffffff',
        borderRadius: 14,
        padding: 14,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    chartHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    chartTitle: {
        fontSize: 13,
        fontWeight: '800',
        color: '#0f172a',
    },
    chartSubtitle: {
        fontSize: 11,
        color: '#64748b',
        marginTop: 2,
    },
    barChartRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        width: '100%',
        marginTop: 14,
        paddingBottom: 4,
    },
    barCol: {
        flex: 1,
        alignItems: 'center',
    },
    barValContainer: {
        height: 16,
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginBottom: 3,
    },
    barValBadge: {
        backgroundColor: '#dcfce7',
        paddingHorizontal: 2,
        paddingVertical: 1,
        borderRadius: 3,
        borderWidth: 0.5,
        borderColor: '#bbf7d0',
    },
    barValText: {
        fontSize: 7.5,
        fontWeight: '800',
        color: '#006b2c',
    },
    barTrack: {
        width: 12,
        height: 90,
        backgroundColor: '#f8fafc',
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#f1f5f9',
        justifyContent: 'flex-end',
        alignItems: 'center',
        overflow: 'hidden',
    },
    barFill: {
        width: 12,
        borderRadius: 5,
    },
    barLabel: {
        fontSize: 8.5,
        fontWeight: '600',
        color: '#64748b',
        marginTop: 4,
    },
    barLabelActive: {
        color: '#006b2c',
        fontWeight: '900',
    },
    currentMonthDot: {
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: '#006b2c',
        marginTop: 2,
    },
    segmentRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 4,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    segmentLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: '#334155',
    },
    segmentAmount: {
        fontSize: 12,
        fontWeight: '700',
        color: '#0f172a',
    },
    segmentPct: {
        fontSize: 11,
        color: '#64748b',
    },
    txSection: {
        backgroundColor: '#ffffff',
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    txSectionHeader: {
        marginBottom: 8,
    },
    txSectionTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: '#0f172a',
    },
    txSectionSub: {
        fontSize: 11,
        color: '#64748b',
        marginTop: 2,
    },
    statusFilterScroll: {
        marginVertical: 8,
    },
    statusFilterBtn: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
        backgroundColor: '#f1f5f9',
        marginRight: 6,
    },
    statusFilterBtnActive: {
        backgroundColor: '#006b2c',
    },
    statusFilterBtnText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#475569',
    },
    statusFilterBtnTextActive: {
        color: '#ffffff',
        fontWeight: '800',
    },
    txSearchWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8fafc',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 7,
        marginVertical: 8,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        gap: 6,
    },
    txSearchInput: {
        flex: 1,
        fontSize: 12,
        color: '#0f172a',
        padding: 0,
    },
    emptyBox: {
        paddingVertical: 32,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 12,
        color: '#94a3b8',
        marginTop: 6,
    },
    txRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderColor: '#f1f5f9',
    },
    txIconBox: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    txCode: {
        fontSize: 12,
        fontWeight: '800',
        color: '#0f172a',
    },
    methodTag: {
        backgroundColor: '#f1f5f9',
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 4,
    },
    methodTagText: {
        fontSize: 9,
        fontWeight: '700',
        color: '#475569',
    },
    txCustomer: {
        fontSize: 12,
        color: '#334155',
        fontWeight: '600',
        marginTop: 2,
    },
    txFieldText: {
        fontSize: 11,
        color: '#64748b',
        marginTop: 1,
    },
    txDate: {
        fontSize: 10,
        color: '#94a3b8',
        marginTop: 1,
    },
    txAmount: {
        fontSize: 13,
        fontWeight: '800',
    },
    txDiscount: {
        fontSize: 9,
        color: '#ef4444',
        fontWeight: '600',
        marginTop: 1,
    },
    statusBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginTop: 3,
    },
    statusBadgeText: {
        fontSize: 9,
        fontWeight: '800',
    },
});
