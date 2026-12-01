import React, { useState, useEffect, useContext, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    Modal,
    TextInput,
    RefreshControl,
    SafeAreaView,
    Linking,
    Platform,
    Share
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from '../context/AuthContext';
import { getFieldsApi } from '../api/fieldsApi';
import { getBookingsApi } from '../api/bookingsApi';
import {
    getCleaningLogsApi,
    createCleaningLogApi,
    getLostFoundItemsApi,
    createLostFoundItemApi,
    updateLostFoundStatusApi,
    deleteLostFoundItemApi,
    toggleLostFoundStatusApi,
    createMaintenanceIssueApi
} from '../api/facilityApi';

// Đồng bộ chính xác tên khóa Storage với bản Web
const STORAGE_KEY = 'pitch_cleaning_status';
const LOGS_KEY = 'pitch_cleaning_logs';
const LOST_KEY = 'pitch_lost_found_items';
const ISSUES_KEY = 'pitch_maintenance_issues';
const HISTORY_KEY = 'pitch_cleaning_history';

// Helper lấy số phút bắt đầu của ca để sắp xếp từ sớm đến muộn (chuẩn theo bản Web)
const getSlotStartMinutes = (timeStr) => {
    if (!timeStr) return 9999;
    const match = String(timeStr).match(/(\d{1,2}):(\d{2})/);
    if (match) {
        return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
    }
    return 9999;
};

// Dữ liệu mẫu khởi tạo lịch sử dọn dẹp đa ngày (Hôm nay, Tuần này, Tháng này) - Chuẩn Web CleaningStatsPanel
export const generateSeedCleaningHistory = (fieldList = []) => {
    const todayStr = new Date().toLocaleDateString('en-CA');
    const now = new Date();

    const getOffsetDateStr = (daysAgo) => {
        const target = new Date(now);
        target.setDate(target.getDate() - daysAgo);
        return target.toLocaleDateString('en-CA');
    };

    const getFieldInfo = (idx) => {
        if (fieldList && fieldList.length > 0) {
            const f = fieldList[idx % fieldList.length];
            return {
                name: f.field_name,
                type: f.field_type || 'Sân cỏ nhân tạo',
            };
        }
        const defaults = [
            { name: 'Sân bóng đá Duy Tân', type: '5 vs 5' },
            { name: 'Sân bóng đá Chuyên Việt', type: '5 vs 5' },
            { name: 'Sân Bóng An Phúc', type: '7 vs 7' },
            { name: 'Sân Bóng Paracel - Quang Nguyễn', type: '7 vs 7' },
            { name: 'Sân Bóng Trang Hoàng', type: '11 vs 11' },
            { name: 'Sân bóng đá Trưng Vương - BK8', type: '11 vs 11' },
        ];
        return defaults[idx % defaults.length];
    };

    const f0 = getFieldInfo(0);
    const f1 = getFieldInfo(1);
    const f2 = getFieldInfo(2);
    const f3 = getFieldInfo(3);
    const f4 = getFieldInfo(4);
    const f5 = getFieldInfo(5);

    return [
        // ── HÔM NAY ──
        {
            id: 'cl_seed_1',
            fieldName: f0.name,
            fieldType: f0.type,
            date: todayStr,
            slotTime: '17:00 - 18:00',
            completedAt: '18:05',
            cleanerName: 'Nguyễn Văn Hùng',
            type: 'match',
            reportedBy: 'Quản lý đặt sân',
            reason: 'Ca đá hoàn thành',
            notes: 'Quét sạch vỏ chai nhựa ở ghế chờ, thu gom 2 bóng cho thuê, mặt cỏ sạch sẽ.',
            lostItemReported: false,
        },
        {
            id: 'cl_seed_2',
            fieldName: f1.name,
            fieldType: f1.type,
            date: todayStr,
            slotTime: '16:00 - 17:00',
            completedAt: '17:12',
            cleanerName: 'Trần Thị Mai',
            type: 'match',
            reportedBy: 'Quản lý đặt sân',
            reason: 'Ca đá hoàn thành',
            notes: 'Dọn rác hàng ghế chờ, kiểm tra lưới khung thành và móc neo an toàn.',
            lostItemReported: true,
        },
        {
            id: 'cl_seed_3',
            fieldName: f2.name,
            fieldType: f2.type,
            date: todayStr,
            slotTime: '15:30 - 16:30',
            completedAt: '16:40',
            cleanerName: 'Lê Quốc Bảo',
            type: 'urgent',
            reportedBy: 'Nguyễn Quản Trị',
            reason: 'Quản lý đặt sân báo khẩn cấp',
            notes: 'Khách làm đổ nước giải khát ở đường biên, đã lau khô và xịt khử khuẩn mặt sân.',
            lostItemReported: false,
        },
        {
            id: 'cl_seed_4',
            fieldName: f3.name,
            fieldType: f3.type,
            date: todayStr,
            slotTime: '14:00 - 15:00',
            completedAt: '15:08',
            cleanerName: 'Nguyễn Văn Hùng',
            type: 'match',
            reportedBy: 'Hệ thống tự động',
            reason: 'Ca đá hoàn thành',
            notes: 'Thu gom áo bib thuê, quét dọn rác khu vực kỹ thuật hai đội.',
            lostItemReported: false,
        },

        // ── TUẦN NÀY (Các ngày trước) ──
        {
            id: 'cl_seed_5',
            fieldName: f4.name,
            fieldType: f4.type,
            date: getOffsetDateStr(1),
            slotTime: '19:00 - 20:30',
            completedAt: '20:45',
            cleanerName: 'Trần Thị Mai',
            type: 'match',
            reportedBy: 'Quản lý đặt sân',
            reason: 'Trận giao hữu kết thúc',
            notes: 'Kiểm tra lưới khung thành 11m, dọn sạch 4 thùng rác quanh sân cỏ.',
            lostItemReported: false,
        },
        {
            id: 'cl_seed_6',
            fieldName: f5.name,
            fieldType: f5.type,
            date: getOffsetDateStr(2),
            slotTime: '17:30 - 19:00',
            completedAt: '19:15',
            cleanerName: 'Lê Quốc Bảo',
            type: 'match',
            reportedBy: 'Hệ thống tự động',
            reason: 'Ca đá hoàn thành',
            notes: 'Rà soát dị vật an toàn, nhặt đinh ghim bảng số trên mặt cỏ nhân tạo.',
            lostItemReported: false,
        },
        {
            id: 'cl_seed_7',
            fieldName: f0.name,
            fieldType: f0.type,
            date: getOffsetDateStr(2),
            slotTime: '20:00 - 21:00',
            completedAt: '21:10',
            cleanerName: 'Nguyễn Văn Hùng',
            type: 'urgent',
            reportedBy: 'Trần Quản Lý',
            reason: 'Quản lý đặt sân báo khẩn cấp',
            notes: 'Khách để lại nhiều rác sau giải mini, tập kết 3 túi rác ra khu xử lý.',
            lostItemReported: true,
        },
        {
            id: 'cl_seed_8',
            fieldName: f1.name,
            fieldType: f1.type,
            date: getOffsetDateStr(3),
            slotTime: '18:00 - 19:00',
            completedAt: '19:10',
            cleanerName: 'Trần Thị Mai',
            type: 'match',
            reportedBy: 'Quản lý đặt sân',
            reason: 'Ca đá hoàn thành',
            notes: 'Thu dọn rác khu vực khán đài phụ, kiểm tra hệ thống thoát nước.',
            lostItemReported: false,
        },
        {
            id: 'cl_seed_9',
            fieldName: f2.name,
            fieldType: f2.type,
            date: getOffsetDateStr(4),
            slotTime: '16:00 - 17:00',
            completedAt: '17:05',
            cleanerName: 'Nguyễn Văn Hùng',
            type: 'match',
            reportedBy: 'Hệ thống tự động',
            reason: 'Ca đá hoàn thành',
            notes: 'Vệ sinh sạch sẽ sau ca tập chiều, trả bóng vào phòng dụng cụ.',
            lostItemReported: false,
        },
        {
            id: 'cl_seed_10',
            fieldName: f3.name,
            fieldType: f3.type,
            date: getOffsetDateStr(5),
            slotTime: '17:30 - 19:00',
            completedAt: '19:20',
            cleanerName: 'Lê Quốc Bảo',
            type: 'urgent',
            reportedBy: 'Lễ tân',
            reason: 'Yêu cầu dọn khẩn cấp',
            notes: 'Thu dọn vỏ bóng gãy và băng dán cơ của cầu thủ sau trận giao lưu.',
            lostItemReported: false,
        },

        // ── THÁNG NÀY (Tuần trước) ──
        {
            id: 'cl_seed_11',
            fieldName: f4.name,
            fieldType: f4.type,
            date: getOffsetDateStr(8),
            slotTime: '18:30 - 20:00',
            completedAt: '20:15',
            cleanerName: 'Trần Thị Mai',
            type: 'match',
            reportedBy: 'Quản lý đặt sân',
            reason: 'Ca đá hoàn thành',
            notes: 'Dọn sạch khu vực kỹ thuật hai đội, lau bảng tỉ số điện tử.',
            lostItemReported: false,
        },
        {
            id: 'cl_seed_12',
            fieldName: f0.name,
            fieldType: f0.type,
            date: getOffsetDateStr(10),
            slotTime: '17:00 - 18:00',
            completedAt: '18:10',
            cleanerName: 'Nguyễn Văn Hùng',
            type: 'urgent',
            reportedBy: 'Admin',
            reason: 'Quản lý đặt sân báo khẩn cấp',
            notes: 'Dọn chai thủy tinh vỡ cạnh rào chắn an toàn phía sau gôn.',
            lostItemReported: false,
        },
        {
            id: 'cl_seed_13',
            fieldName: f2.name,
            fieldType: f2.type,
            date: getOffsetDateStr(12),
            slotTime: '19:00 - 20:30',
            completedAt: '20:45',
            cleanerName: 'Trần Thị Mai',
            type: 'match',
            reportedBy: 'Quản lý đặt sân',
            reason: 'Ca đá hoàn thành',
            notes: 'Thu gom áo bib thuê, quét dọn ghế chờ của khán giả.',
            lostItemReported: false,
        },
        {
            id: 'cl_seed_14',
            fieldName: f1.name,
            fieldType: f1.type,
            date: getOffsetDateStr(15),
            slotTime: '16:00 - 17:00',
            completedAt: '17:15',
            cleanerName: 'Nguyễn Văn Hùng',
            type: 'match',
            reportedBy: 'Hệ thống tự động',
            reason: 'Ca đá hoàn thành',
            notes: 'Vệ sinh đường biên, thay túi đựng rác mới tại các cột góc.',
            lostItemReported: false,
        },
        {
            id: 'cl_seed_15',
            fieldName: f5.name,
            fieldType: f5.type,
            date: getOffsetDateStr(18),
            slotTime: '16:30 - 18:00',
            completedAt: '18:15',
            cleanerName: 'Lê Quốc Bảo',
            type: 'match',
            reportedBy: 'Quản lý đặt sân',
            reason: 'Ca đá hoàn thành',
            notes: 'Kiểm tra mặt cỏ, bảo dưỡng rãnh thoát nước sau mưa nhẹ.',
            lostItemReported: false,
        },
    ];
};

export default function CleaningScreen({ navigation }) {
    const { user } = useContext(AuthContext);
    const [fields, setFields] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [cleaningStatus, setCleaningStatus] = useState({});
    const [cleaningLogs, setCleaningLogs] = useState([]);
    const [lostFoundItems, setLostFoundItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    // Tab chính (Segmented Tab Bar như trang Bảo trì thiết bị):
    // "board": Sân & Ca Dọn | "stats": Thống Kê Ca Vệ Sinh
    const [activeMainTab, setActiveMainTab] = useState('board');

    // Sub-filter trong Tab Sân & Ca Dọn: 'all' | 'urgent' | 'lost_found'
    const [boardSubTab, setBoardSubTab] = useState('all');

    // Sub-filter trong Tab Đồ khách bỏ quên
    const [lostFilterStatus, setLostFilterStatus] = useState('all'); // 'all' | 'pending' | 'returned'
    const [lostSearchQuery, setLostSearchQuery] = useState('');

    // Thống kê ca vệ sinh (Tab 2)
    const [statsRange, setStatsRange] = useState('day'); // 'day' | 'week' | 'month' | 'all'
    const [statsFieldFilter, setStatsFieldFilter] = useState('all');
    const [showFieldSelectModal, setShowFieldSelectModal] = useState(false);
    const [cleaningHistory, setCleaningHistory] = useState([]);

    // Modal 1: Xem chi tiết sân (Detail Modal)
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [detailField, setDetailField] = useState(null);

    // Modal 2: Báo hỏng thiết bị cho Kỹ thuật
    const [showReportModal, setShowReportModal] = useState(false);
    const [reportingField, setReportingField] = useState(null);
    const [issueData, setIssueData] = useState({
        category: 'Lưới khung thành & Cột',
        priority: 'Khẩn cấp',
        description: '',
    });

    // Modal 3: Ghi nhận đồ khách bỏ quên mới
    const [showLostModal, setShowLostModal] = useState(false);
    const [reportingLostField, setReportingLostField] = useState(null);
    const [lostData, setLostData] = useState({
        itemType: 'Áo khoác / Trang phục thi đấu',
        location: 'Băng ghế chờ khán đài',
        description: '',
        guestInfo: '',
        customerPhone: '',
        bookingDate: new Date().toLocaleDateString('en-CA'),
    });

    // Modal 4: Chỉnh sửa đồ thất lạc (Edit Lost Item Modal)
    const [showEditLostModal, setShowEditLostModal] = useState(false);
    const [editingLostItem, setEditingLostItem] = useState(null);

    const formatDateVN = (dateStr) => {
        if (!dateStr) return new Date().toLocaleDateString('vi-VN');
        try {
            const parts = String(dateStr).slice(0, 10).split('-');
            if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
            return dateStr;
        } catch {
            return dateStr;
        }
    };

    // Kiểm tra ca dọn có diễn ra trong ngày hôm nay hay không (đồng bộ chuẩn với bản Web)
    const isSessionToday = (s, todayStr, todayFormatted) => {
        if (!s) return false;
        if (s.rawDate && s.rawDate === todayStr) return true;
        if (s.date) {
            const dStr = String(s.date).trim();
            if (dStr === todayFormatted || dStr === todayStr) return true;
            const parts = dStr.split('/');
            if (parts.length === 3) {
                const standardDate = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                if (standardDate === todayStr) return true;
            }
            return false;
        }
        if (typeof s.id === 'number' && s.id > 1000000000000) {
            const itemDateStr = new Date(s.id).toLocaleDateString('en-CA');
            return itemDateStr === todayStr;
        }
        return false;
    };

    // Helper chuẩn hóa hiển thị tiêu đề ca không bị lặp chữ "Ca"
    const formatSessionTitle = (timeStr) => {
        const clean = String(timeStr || '').trim();
        if (!clean) return 'Ca thi đấu';
        if (clean.toLowerCase().startsWith('ca ')) return clean;
        if (clean.toLowerCase().startsWith('ca')) return `Ca ${clean.slice(2).trim()}`;
        return `Ca ${clean}`;
    };

    // Helper chuẩn hóa hiển thị thời gian hoàn thành (không để text 'Hôm nay' thô)
    const formatCompletedAt = (timeStr, itemTime) => {
        const clean = String(timeStr || '').trim();
        if (clean && clean !== 'Hôm nay' && clean !== 'hôm nay') {
            return clean;
        }
        if (itemTime && String(itemTime).includes('-')) {
            const parts = String(itemTime).split('-');
            if (parts.length > 1 && parts[1].trim()) {
                return parts[1].trim();
            }
        }
        return new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    };

    const loadAllData = async () => {
        try {
            const todayStr = new Date().toLocaleDateString('en-CA');

            // 100% LẤY DỮ LIỆU TỪ CƠ SỞ DỮ LIỆU BACKEND API - KHÔNG TỰ TẠO DỮ LIỆU ẢO
            const [
                fieldsRes,
                bookingsRes,
                cleaningApiRes,
                lostApiRes,
                savedStatusStr,
                savedLogsStr,
                savedLostStr,
            ] = await Promise.allSettled([
                getFieldsApi({ show_all: 'true' }),
                getBookingsApi(),
                getCleaningLogsApi(),
                getLostFoundItemsApi(),
                AsyncStorage.getItem(STORAGE_KEY),
                AsyncStorage.getItem(LOGS_KEY),
                AsyncStorage.getItem(LOST_KEY),
            ]);

            // 1. Sân bóng từ DB
            let fieldList = [];
            if (fieldsRes.status === 'fulfilled') {
                const fData = fieldsRes.value;
                fieldList = fData?.fields || fData?.results || (Array.isArray(fData) ? fData : []);
            }
            setFields(fieldList);

            // 2. Lịch đặt sân từ DB
            let bookingList = [];
            if (bookingsRes.status === 'fulfilled') {
                const bData = bookingsRes.value;
                bookingList = bData?.bookings || bData?.results || (Array.isArray(bData) ? bData : []);
            }
            setBookings(bookingList);

            const todayBookings = bookingList.filter((b) => {
                const bDate = String(b.date || b.booking_date || '').slice(0, 10);
                return bDate === todayStr || !bDate;
            });

            // 3. Nhật ký dọn dẹp vệ sinh thực tế từ DB hôm nay (100% CSDL)
            let allLogs = [];
            if (cleaningApiRes.status === 'fulfilled' && Array.isArray(cleaningApiRes.value)) {
                allLogs = cleaningApiRes.value;
            }
            // Chỉ lấy các ca dọn dẹp thực sự diễn ra trong ngày hôm nay từ CSDL
            const todayLogs = allLogs.filter((l) => {
                if (!l.created_at) return false;
                return String(l.created_at).slice(0, 10) === todayStr;
            }).map((l, idx) => ({
                id: l.id || `log_${idx}`,
                time: l.created_at ? new Date(l.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '',
                fieldName: l.field_name || l.field?.name || 'Sân bóng',
                fieldId: l.field || l.field_id,
                statusText: l.status_text || (l.status === 'clean' ? 'Đã dọn xong sau ca' : 'Cần dọn sau ca'),
                cleaner: l.cleaner_name || 'Nhân viên vệ sinh',
                rawDate: todayStr,
            }));

            // Luôn bám sát CSDL thực tế hôm nay
            setCleaningLogs(todayLogs);

            // 4. Trạng thái vệ sinh & các ca đã dọn hôm nay của từng sân từ DB & local storage (chuẩn hóa dữ liệu với bản Web)
            let savedStatusObj = {};
            if (savedStatusStr.status === 'fulfilled' && savedStatusStr.value) {
                try {
                    savedStatusObj = JSON.parse(savedStatusStr.value) || {};
                } catch { }
            }

            const todayFormatted = formatDateVN(todayStr);
            const statusObj = {};

            // 100% CSDL LÀ NGUỒN CHUẨN: Lấy toàn bộ log dọn dẹp hôm nay từ CSDL backend
            const todayBackendLogs = allLogs.filter((log) => {
                if (!log || !log.created_at) return false;
                return String(log.created_at).slice(0, 10) === todayStr;
            });

            fieldList.forEach((f) => {
                const fId = f.id;
                const fName = f.field_name;

                // Lọc tất cả log hôm nay của sân này trong CSDL
                const fieldLogs = todayBackendLogs.filter((log) =>
                    String(log.field || '') === String(fId) ||
                    String(log.field_name || log.fieldName || '').toLowerCase().trim() === String(fName).toLowerCase().trim()
                );

                // Sắp xếp theo created_at tăng dần để log mới nhất ghi đè
                fieldLogs.sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));

                // Danh sách các ca ĐÃ DỌN XONG THỰC TẾ TRONG CSDL HÔM NAY
                const cleanLogs = fieldLogs.filter((l) => l.status === 'clean');
                const cleanedSessions = [];
                const cleanedTimes = [];

                cleanLogs.forEach((log) => {
                    let slotTime = log.cleaned_match_time || '';
                    if (!slotTime && log.status_text) {
                        const m = log.status_text.match(/(\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2})/);
                        if (m) slotTime = m[1];
                    }
                    if (!slotTime && log.start_time) slotTime = log.start_time;

                    if (slotTime && !cleanedTimes.includes(slotTime)) {
                        cleanedTimes.push(slotTime);
                        const completedTimeStr = log.end_time || log.start_time || (log.created_at ? new Date(log.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : 'Hôm nay');
                        const isUrgent = Boolean(
                            (log.status_text && (log.status_text.includes('khẩn cấp') || log.status_text.includes('gấp'))) ||
                            (log.notes && (log.notes.includes('khẩn cấp') || log.notes.includes('gấp'))) ||
                            log.type === 'urgent'
                        );
                        cleanedSessions.push({
                            id: log.id || `cl_${Date.now()}`,
                            time: slotTime,
                            name: log.cleaned_match_customer || 'Khách đặt sân',
                            phone: '',
                            date: todayFormatted,
                            rawDate: todayStr,
                            completedAt: completedTimeStr,
                            type: isUrgent ? 'urgent' : 'match',
                            reportedBy: log.cleaner_name || 'Nhân viên vệ sinh',
                            reason: log.notes || log.status_text || 'Đã hoàn tất dọn dẹp',
                        });
                    }
                });

                // Trạng thái mới nhất của sân từ CSDL backend (nếu có log)
                const latestLog = fieldLogs.length > 0 ? fieldLogs[fieldLogs.length - 1] : null;

                let pitchStatus = 'clean';
                let cleaningReason = null;
                let completedMatch = null;
                let reportedTime = null;
                let reportedBy = null;
                let reportedNotes = null;
                let lastCleaned = cleanedSessions.length > 0
                    ? `Đã dọn xong (${cleanedSessions[cleanedSessions.length - 1].completedAt})`
                    : 'Sẵn sàng đón khách';

                if (latestLog) {
                    pitchStatus = latestLog.status || 'clean';
                    if (latestLog.status === 'needs_clean') {
                        cleaningReason = 'urgent';
                        completedMatch = {
                            time: latestLog.cleaned_match_time || '',
                            name: latestLog.cleaned_match_customer || 'Khách đặt sân',
                            reason: latestLog.notes || latestLog.status_text || 'Ca đá hoàn thành - Cần dọn gấp',
                        };
                        lastCleaned = latestLog.status_text || 'Cần dọn dẹp';
                        reportedTime = latestLog.start_time || (latestLog.created_at ? new Date(latestLog.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : 'Vừa xong');
                        reportedBy = latestLog.cleaner_name || 'Quản lý đặt sân';
                        reportedNotes = latestLog.notes || latestLog.status_text || 'Cần dọn dẹp khẩn cấp';
                    } else if (latestLog.status === 'clean') {
                        cleaningReason = null;
                        lastCleaned = latestLog.status_text || `Đã dọn xong lúc ${latestLog.start_time || ''}`.trim();
                    }
                }

                const fieldStatusObj = {
                    status: pitchStatus,
                    cleaningReason,
                    completedMatch,
                    cleanedBookingKey: cleanedTimes.length > 0 ? cleanedTimes.join(',') : null,
                    cleanedSessions,
                    lastCleaned,
                    reportedTime,
                    reportedBy,
                    notes: reportedNotes,
                    cleanerName: latestLog?.cleaner_name || 'Nhân viên vệ sinh',
                    isCleanedToday: cleanedSessions.length > 0,
                };

                statusObj[fId] = fieldStatusObj;
                if (fName) statusObj[fName] = fieldStatusObj;
            });

            // Tự động phát hiện các ca đá trong ngày đã hoàn thành hoặc hết giờ thi đấu để chuyển sang CẦN DỌN GẤP
            const now = new Date();
            const currentHour = now.getHours();
            const currentMinute = now.getMinutes();

            todayBookings.forEach((b) => {
                const statusLower = String(b.status || '').toLowerCase();
                const bTime = b.time || (b.start_time && b.end_time ? `${b.start_time.slice(0, 5)} - ${b.end_time.slice(0, 5)}` : '');
                const timeParts = String(bTime).split('-');
                if (timeParts.length >= 2) {
                    const endTimeStr = timeParts[1].trim();
                    const m = endTimeStr.match(/^(\d{1,2}):(\d{2})/);
                    if (m) {
                        const endH = parseInt(m[1], 10);
                        const endM = parseInt(m[2], 10);
                        const isTimeEnded = currentHour > endH || (currentHour === endH && currentMinute >= endM);
                        const isEnded = isTimeEnded || statusLower === 'completed';

                        if (isEnded) {
                            const matchField = fieldList.find((f) => f.field_name === (b.field || b.field_name) || String(f.id) === String(b.field_id || b.field));
                            const fKey = matchField?.id || b.field_id || b.field;
                            const fName = matchField?.field_name || b.field || b.field_name;

                            const curSessions = (statusObj[fKey]?.cleanedSessions || statusObj[fName]?.cleanedSessions || []);
                            const isCleaned = curSessions.some((s) => s.time === bTime) ||
                                              Boolean(statusObj[fKey]?.cleanedBookingKey?.includes(bTime)) ||
                                              Boolean(statusObj[fName]?.cleanedBookingKey?.includes(bTime));

                            if (!isCleaned) {
                                const updateObj = {
                                    ...(statusObj[fKey] || statusObj[fName] || {}),
                                    status: 'needs_clean',
                                    cleaningReason: 'urgent',
                                    lastCleaned: `Ca ${bTime} hoàn thành - Cần dọn gấp`,
                                    cleanerName: 'Chờ dọn dẹp',
                                    notes: `Ca đá ${bTime} của ${b.name || b.customer_name || 'khách'} vừa hoàn thành. Cần dọn dẹp gấp!`,
                                    completedMatch: {
                                        time: bTime,
                                        name: b.name || b.customer_name || 'Khách đặt sân',
                                        phone: b.phone || b.customer_phone || '',
                                        reason: 'Ca đá vừa hoàn thành - Cần dọn gấp',
                                    },
                                    cleanedSessions: curSessions,
                                };
                                if (fKey) statusObj[fKey] = updateObj;
                                if (fName) statusObj[fName] = updateObj;
                            }
                        }
                    }
                }
            });

            setCleaningStatus(statusObj);
            try {
                await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(statusObj));
            } catch { }

            // 5. Đồ khách bỏ quên trực tiếp từ CSDL backend (LostFoundItemViewSet) đồng bộ với bản Web
            let lostList = [];
            if (lostApiRes.status === 'fulfilled' && Array.isArray(lostApiRes.value)) {
                lostList = lostApiRes.value;
            } else if (savedLostStr.status === 'fulfilled' && savedLostStr.value) {
                try {
                    const parsed = JSON.parse(savedLostStr.value);
                    if (Array.isArray(parsed)) lostList = parsed;
                } catch { }
            }
            setLostFoundItems(lostList);

            // 6. Lịch sử thống kê ca dọn đa ngày (pitch_cleaning_history)
            let historyList = [];
            try {
                const savedHistoryStr = await AsyncStorage.getItem(HISTORY_KEY);
                if (savedHistoryStr) {
                    const parsed = JSON.parse(savedHistoryStr);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        historyList = parsed;
                    }
                }
            } catch {}

            if (historyList.length === 0) {
                historyList = generateSeedCleaningHistory(fieldList);
                try {
                    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(historyList));
                } catch {}
            }
            setCleaningHistory(historyList);
        } catch (err) {
            console.warn('Lỗi tải dữ liệu vệ sinh sân:', err.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        loadAllData();

        // 1. Lắng nghe sự kiện đồng bộ realtime cross-tab giữa các tab (khi chạy trên Web browser)
        const handleStorage = (e) => {
            if (e.key === 'football_booking_sync_event' || e.key === STORAGE_KEY || e.key === 'pitch_cleaning_status') {
                loadAllData();
            }
        };
        const handleCustomSync = () => {
            loadAllData();
        };

        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
            window.addEventListener('storage', handleStorage);
            window.addEventListener('football_sync', handleCustomSync);
        }

        // 2. Smart Polling tự động làm mới từ CSDL mỗi 3 giây (đảm bảo đồng bộ tức thì khi xóa/sửa đơn đặt sân ở tab khác)
        const pollTimer = setInterval(() => {
            loadAllData();
        }, 3000);

        return () => {
            if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
                window.removeEventListener('storage', handleStorage);
                window.removeEventListener('football_sync', handleCustomSync);
            }
            clearInterval(pollTimer);
        };
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        loadAllData();
    };

    // Tính thông tin ca đá tiếp theo từ DB bookings (đồng bộ logic chuẩn của Web Cleaning.jsx)
    const getFieldScheduleInfo = (field) => {
        const todayStr = new Date().toLocaleDateString('en-CA');
        const todayFormatted = formatDateVN(todayStr);
        const now = new Date();
        const currentMins = now.getHours() * 60 + now.getMinutes();

        const fieldCleaningStatus = cleaningStatus[field?.id] || cleaningStatus[field?.field_name] || {};
        const isFieldClean = !fieldCleaningStatus.status || fieldCleaningStatus.status === 'clean';

        const fieldBookings = bookings.filter((b) => {
            const bDate = String(b.date || b.booking_date || '').slice(0, 10);
            const isToday = bDate === todayStr || !bDate;
            const matchName = String(b.field || b.field_name || '').toLowerCase().trim() === String(field?.field_name || '').toLowerCase().trim();
            const matchId = String(b.field_id || b.field || '') === String(field?.id || '');
            const statusLower = String(b.status || '').toLowerCase();
            const isActive = statusLower === 'confirmed' || statusLower === 'checked_in' || statusLower === 'completed';
            return isToday && (matchName || matchId) && isActive;
        });

        // Sắp xếp các ca đá hôm nay theo giờ bắt đầu tăng dần
        fieldBookings.sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));

        // Parse matches
        const parsedBookings = fieldBookings.map((b) => {
            const statusLower = String(b.status || '').toLowerCase();
            const bTime = b.time || (b.start_time && b.end_time ? `${b.start_time.slice(0, 5)} - ${b.end_time.slice(0, 5)}` : '18:00 - 19:00');
            const parts = String(bTime).split('-');
            const guestName = b.name || b.customer_name || 'Khách đặt sân';
            const guestPhone = b.phone || b.customer_phone || '';
            const bookingDateRaw = String(b.date || b.booking_date || todayStr).slice(0, 10);

            let startMins = 0;
            let endMins = 1440;
            if (parts.length >= 2) {
                const sM = parts[0].trim().match(/^(\d{1,2}):(\d{2})/);
                const eM = parts[1].trim().match(/^(\d{1,2}):(\d{2})/);
                if (sM) startMins = parseInt(sM[1], 10) * 60 + parseInt(sM[2], 10);
                if (eM) endMins = parseInt(eM[1], 10) * 60 + parseInt(eM[2], 10);
            }

            // Kiểm tra ca này đã được dọn sạch sẽ chưa trong ngày hôm nay
            const isCleanedSession = isFieldClean && (
                Boolean(fieldCleaningStatus.cleanedBookingKey?.includes(bTime)) ||
                Boolean(fieldCleaningStatus.cleanedSessions?.some((s) => s.time === bTime))
            );

            const isEnded = currentMins >= endMins || statusLower === 'completed';
            const isOngoing = currentMins >= startMins && currentMins < endMins && statusLower !== 'completed';
            const diffToStart = startMins - currentMins;

            return {
                ...b,
                time: bTime,
                name: guestName,
                phone: guestPhone,
                rawDate: bookingDateRaw,
                formattedDate: formatDateVN(bookingDateRaw),
                startMins,
                endMins,
                isEnded,
                isOngoing,
                diffToStart,
                minutesLeft: Math.max(0, diffToStart),
                remainingOngoingMins: Math.max(0, endMins - currentMins),
                isCleaned: isCleanedSession,
            };
        });

        const endedBookings = parsedBookings.filter((b) => b.isEnded);
        const recentEndedBooking = endedBookings.length > 0 ? endedBookings[endedBookings.length - 1] : null;

        const activeBookings = parsedBookings.filter(
            (b) => !b.isEnded && String(b.status || '').toLowerCase() !== 'cancelled'
        );

        // Ca tiếp theo gần nhất theo thời gian hôm nay
        const nextBooking = activeBookings.length > 0 ? activeBookings[0] : null;
        const isNextBookingCleaned = isFieldClean;
        const hasActiveUncleanedBooking = !isFieldClean && Boolean(nextBooking);

        const cleanedSessionsList = fieldCleaningStatus.cleanedSessions || [];
        const isEndedBookingCleaned = recentEndedBooking ? (
            cleanedSessionsList.some((s) => s.time === recentEndedBooking.time) ||
            Boolean(fieldCleaningStatus.cleanedBookingKey?.includes(recentEndedBooking.time))
        ) : true;
        const needsCleanAfterMatch = fieldCleaningStatus.status === 'needs_clean' || (recentEndedBooking && !isEndedBookingCleaned);

        let urgencyLevel = 'free'; // 'urgent' | 'ready' | 'upcoming' | 'later' | 'free'
        let statusText = 'Đã dọn sạch sẽ - Sẵn sàng đón khách';

        if (needsCleanAfterMatch) {
            urgencyLevel = 'urgent';
            statusText = fieldCleaningStatus.cleaningReason === 'urgent'
                ? 'Cần dọn gấp (Quản lý đặt sân báo hoàn thành)'
                : `Ca ${recentEndedBooking?.time || ''} kết thúc - Cần dọn gấp!`;
        } else if (nextBooking) {
            urgencyLevel = 'ready';
            statusText = `Đã dọn sẵn sàng đón ca ${nextBooking.time}`;
        } else {
            urgencyLevel = 'ready';
            statusText = 'Đã dọn sạch sẽ - Sẵn sàng đón khách';
        }

        // Nút Đã dọn xong: CHỈ hiển thị khi ca đá hoàn thành cần dọn (needsCleanAfterMatch) hoặc đang dọn (in_progress).
        // Khi đang thời gian chờ tới ca tiếp theo (sân sạch, chờ khách vào) -> BỎ NÚT ĐÃ DỌN XONG!
        const showDoneButton = needsCleanAfterMatch || fieldCleaningStatus.status === 'in_progress';

        return {
            nextBooking,
            isNextBookingCleaned,
            hasActiveUncleanedBooking,
            showDoneButton,
            recentEndedBooking,
            activeEndedBooking: needsCleanAfterMatch ? recentEndedBooking : null,
            urgencyLevel,
            statusText,
            todayBookings: parsedBookings,
            todayFormatted,
            currentMins,
            needsCleanAfterMatch,
            isEndedBookingCleaned,
        };
    };

    // Trích xuất danh sách các ca/nhiệm vụ đã dọn thành công trong ngày của sân (chuẩn 100% bản Web Cleaning.jsx)
    const getFieldCleanedSessions = (field, currentEntry, schedule) => {
        const todayStr = new Date().toLocaleDateString('en-CA');
        const todayFormatted = formatDateVN(todayStr);

        const entry = currentEntry || cleaningStatus[field?.id] || cleaningStatus[field?.field_name] || {};
        const sched = schedule || getFieldScheduleInfo(field);

        let list = [...(entry.cleanedSessions || [])];

        // Lọc bỏ triệt để các session ảo hoặc dữ liệu test cũ (như 'Ca gần nhất', 'done', hoặc giờ lẻ '16:28')
        list = list.filter((s) =>
            s && s.time && s.time !== 'Ca gần nhất' && s.time !== 'done' && s.time !== 'Ca hôm nay' &&
            (String(s.time).includes('-') || s.type === 'urgent') &&
            isSessionToday(s, todayStr, todayFormatted)
        );

        // ĐỐI VỚI CÁC CA ĐÁ (type === 'match'): Chỉ hiển thị nếu ca đó còn tồn tại trong đơn đặt sân hôm nay
        // Nếu người dùng xóa đơn đặt sân ở Quản lý đặt sân, ca đó sẽ lập tức biến mất hoàn toàn khớp với bản Web!
        const existingBookingTimes = new Set();
        (sched?.todayBookings || []).forEach((b) => {
            const bTime = b.time || `${b.start_time || ''} - ${b.end_time || ''}`;
            if (bTime) existingBookingTimes.add(bTime);
        });

        list = list.filter((s) => {
            if (s.type === 'urgent') return true;
            return existingBookingTimes.has(s.time);
        });

        // Sắp xếp các khung giờ từ sớm hơn trước rồi đến muộn hơn
        list.sort((a, b) => {
            const minsA = getSlotStartMinutes(a.time);
            const minsB = getSlotStartMinutes(b.time);
            if (minsA !== minsB) {
                return minsA - minsB;
            }
            return String(a.id || '').localeCompare(String(b.id || ''));
        });

        return list;
    };

    // Action: Bấm "Đã dọn xong" -> lưu trực tiếp vào CSDL backend & state
    const handleUpdateStatus = async (fieldId, fieldName, newStatus) => {
        const todayStr = new Date().toLocaleDateString('en-CA');
        const todayFormatted = formatDateVN(todayStr);
        const currentEntry = cleaningStatus[fieldId] || cleaningStatus[fieldName] || {};
        const nowTimeStr = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        const sched = getFieldScheduleInfo({ id: fieldId, field_name: fieldName });

        const slotTime = sched.recentEndedBooking?.time || currentEntry.completedMatch?.time || sched.nextBooking?.time || 'Sau ca thi đấu';
        const relatedBooking = sched.recentEndedBooking || currentEntry.completedMatch || sched.nextBooking;
        const isUrgent = currentEntry.cleaningReason === 'urgent' || currentEntry.status === 'needs_clean';

        const sessionItem = {
            id: `session_${Date.now()}`,
            time: slotTime,
            name: relatedBooking?.name || currentEntry.completedMatch?.name || 'Khách đặt sân',
            phone: relatedBooking?.phone || currentEntry.completedMatch?.phone || '',
            date: relatedBooking?.formattedDate || todayFormatted,
            rawDate: todayStr,
            completedAt: nowTimeStr,
            type: isUrgent ? 'urgent' : 'match',
            reportedBy: currentEntry.reportedBy || user?.full_name || 'Nhân viên dọn dẹp',
            reason: currentEntry.notes || currentEntry.status_text || (isUrgent ? 'Báo dọn khẩn cấp' : (sched.recentEndedBooking ? `Dọn sau ca ${slotTime}` : (sched.nextBooking ? 'Dọn dẹp chuẩn bị đón ca tới' : 'Ca đá hoàn thành'))),
        };

        const cleanedBookingKey = `${slotTime}_${todayStr}`;
        const rawExisting = currentEntry.cleanedSessions || [];
        const existingSessions = rawExisting.filter(
            (s) => s && s.time && s.time !== 'done' && s.time !== 'Ca gần nhất' && s.time !== 'Ca hôm nay' &&
            (String(s.time).includes('-') || s.type === 'urgent')
        );
        const updatedSessions = [sessionItem, ...existingSessions.filter((s) => s.time !== slotTime)];

        // Sắp xếp các ca đã dọn từ sớm đến muộn
        updatedSessions.sort((a, b) => {
            const minsA = getSlotStartMinutes(a.time);
            const minsB = getSlotStartMinutes(b.time);
            if (minsA !== minsB) return minsA - minsB;
            return String(a.time || '').localeCompare(String(b.time || ''));
        });

        const updatedEntry = {
            ...currentEntry,
            status: newStatus,
            cleaningReason: newStatus === 'clean' ? null : currentEntry.cleaningReason,
            cleanedBookingKey: cleanedBookingKey,
            isCleanedToday: newStatus === 'clean' ? true : currentEntry.isCleanedToday,
            completedAt: nowTimeStr,
            lastCleaned: `Đã dọn xong lúc ${nowTimeStr}`,
            cleanerName: user?.full_name || 'Nhân viên vệ sinh',
            cleanedSessions: updatedSessions,
        };

        const updatedStatus = {
            ...cleaningStatus,
            [fieldName]: updatedEntry,
        };
        if (fieldId) updatedStatus[fieldId] = updatedEntry;
        setCleaningStatus(updatedStatus);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedStatus));

        // Thêm log mới vào danh sách
        const newLog = {
            id: `log_${Date.now()}`,
            time: nowTimeStr,
            rawDate: todayStr,
            fieldName: fieldName,
            statusText: `Đã dọn xong chuẩn bị đón ca ${slotTime}`,
            cleaner: user?.full_name || 'Nhân viên vệ sinh',
        };
        setCleaningLogs([newLog, ...cleaningLogs]);
        await AsyncStorage.setItem(LOGS_KEY, JSON.stringify([newLog, ...cleaningLogs]));

        // Thêm vào lịch sử ca dọn để cập nhật tức thì tab Thống kê ca vệ sinh
        const histItem = {
            id: `cl_act_${Date.now()}`,
            fieldName: fieldName,
            fieldType: sched.fieldType || 'Sân cỏ nhân tạo',
            date: todayStr,
            slotTime: slotTime,
            completedAt: nowTimeStr,
            cleanerName: user?.full_name || 'Nhân viên vệ sinh',
            type: isUrgent ? 'urgent' : 'match',
            reportedBy: user?.full_name || 'Nhân viên dọn dẹp',
            reason: sessionItem.reason,
            notes: `Đã dọn dẹp sạch sẽ chuẩn bị đón ca ${slotTime}.`,
            lostItemReported: false,
        };
        const nextHistory = [histItem, ...cleaningHistory];
        setCleaningHistory(nextHistory);
        await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));

        // 1. Dọn sân xong KHÔNG tự ý đổi trạng thái đơn đặt sân của khách sang 'Completed'
        // (Đơn chỉ hoàn thành khi khách đá xong hoặc do Quản lý/Lễ tân xác nhận)

        // 2. Lưu vào cơ sở dữ liệu backend facility qua API
        try {
            await createCleaningLogApi({
                field: typeof fieldId === 'string' && fieldId.length > 5 ? fieldId : null,
                field_name: fieldName,
                booking: relatedBooking?.id || null,
                status: newStatus,
                status_text: `Đã dọn xong lúc ${nowTimeStr}`,
                cleaner_name: user?.full_name || 'Nhân viên vệ sinh',
                cleaned_match_time: slotTime,
                cleaned_match_customer: relatedBooking?.name || currentEntry.completedMatch?.name || 'Khách đặt sân',
                start_time: currentEntry.reportedTime || currentEntry.start_time || nowTimeStr,
                end_time: nowTimeStr,
                notes: sessionItem.reason,
            });
        } catch { }

        // 3. Phát event đồng bộ cross-tab nếu trên môi trường web
        if (typeof window !== 'undefined' && window.localStorage) {
            try {
                const syncData = {
                    type: 'pitch_cleaned',
                    payload: { fieldId, fieldName, time: slotTime },
                    timestamp: Date.now(),
                };
                window.localStorage.setItem('football_booking_sync_event', JSON.stringify(syncData));
                window.dispatchEvent(new CustomEvent('football_sync', { detail: syncData }));
            } catch { }
        }

        Alert.alert('Thành công', `Đã cập nhật ${fieldName}: Sạch sẽ, sẵn sàng đón ca ${slotTime}!`);
    };

    // Open Detail Modal
    const openDetailModal = (field) => {
        setDetailField(field);
        setShowDetailModal(true);
    };

    // Open Report Maintenance Modal
    const openReportModal = (field) => {
        setReportingField(field);
        setIssueData({
            category: 'Lưới khung thành & Cột',
            priority: 'Khẩn cấp',
            description: '',
        });
        setShowReportModal(true);
    };

    // Gửi báo hỏng sang module Bảo trì (lưu vào DB)
    const handleSubmitReport = async () => {
        if (!issueData.description.trim()) {
            Alert.alert('Thiếu thông tin', 'Vui lòng mô tả chi tiết vị trí hư hỏng.');
            return;
        }

        const fieldName = reportingField?.field_name || 'Sân bóng';

        try {
            await createMaintenanceIssueApi({
                field: reportingField?.id || null,
                field_name: fieldName,
                category: issueData.category,
                priority: issueData.priority,
                description: issueData.description.trim(),
                estimated_cost: 500000,
                reported_by_name: user?.full_name || 'Nhân viên dọn dẹp vệ sinh (sau ca)',
                status: 'pending',
            });

            const savedIssues = await AsyncStorage.getItem(ISSUES_KEY);
            let issueList = savedIssues ? JSON.parse(savedIssues) : [];
            issueList.unshift({
                id: `iss_${Date.now()}`,
                fieldName: fieldName,
                field_name: fieldName,
                category: issueData.category,
                priority: issueData.priority,
                description: issueData.description.trim(),
                estimatedCost: 500000,
                estimated_cost: 500000,
                cost: 0,
                reportedBy: user?.full_name || 'Nhân viên dọn dẹp vệ sinh (sau ca)',
                status: 'pending',
                createdAt: 'Vừa xong',
            });
            await AsyncStorage.setItem(ISSUES_KEY, JSON.stringify(issueList));

            if (typeof window !== 'undefined' && window.localStorage) {
                try {
                    const syncData = {
                        type: 'pitch_maintenance_reported',
                        fieldName,
                        timestamp: Date.now(),
                    };
                    window.localStorage.setItem('football_booking_sync_event', JSON.stringify(syncData));
                    window.dispatchEvent(new CustomEvent('football_sync', { detail: syncData }));
                } catch { }
            }

            setShowReportModal(false);
            Alert.alert('Đã gửi báo hỏng', `Đã chuyển phiếu báo hỏng tại ${fieldName} cho bộ phận Kỹ thuật!`);
        } catch (err) {
            Alert.alert('Lỗi', 'Không thể gửi phiếu báo hỏng: ' + err.message);
        }
    };

    // Open Ghi nhận đồ bỏ quên Modal
    const openLostModal = (field) => {
        const targetField = field || (fields.length > 0 ? fields[0] : null);
        setReportingLostField(targetField);
        const sched = targetField ? getFieldScheduleInfo(targetField) : null;
        const lastGuest = sched?.recentEndedBooking?.name
            ? `Khách: ${sched.recentEndedBooking.name} (${sched.recentEndedBooking.time || 'Ca gần nhất'})`
            : sched?.nextBooking?.name
                ? `Khách: ${sched.nextBooking.name} (${sched.nextBooking.time})`
                : 'Khách ca gần nhất';
        const guestPhone = sched?.recentEndedBooking?.phone || sched?.nextBooking?.phone || '';
        const bDate = sched?.recentEndedBooking?.date
            ? String(sched.recentEndedBooking.date).slice(0, 10)
            : new Date().toLocaleDateString('en-CA');

        setLostData({
            itemType: 'Áo khoác / Trang phục thi đấu',
            location: 'Băng ghế chờ khán đài',
            description: '',
            guestInfo: lastGuest,
            customerPhone: guestPhone,
            bookingDate: bDate,
        });
        setShowLostModal(true);
    };

    // Lưu đồ thất lạc mới vào CSDL backend
    const handleSubmitLostItem = async () => {
        if (!lostData.description.trim()) {
            Alert.alert('Thiếu thông tin', 'Vui lòng nhập mô tả món đồ nhặt được.');
            return;
        }

        const fieldName = reportingLostField?.field_name || (fields[0]?.field_name || 'Sân bóng');
        const nowTime = `${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} Hôm nay`;

        try {
            const payload = {
                field: reportingLostField?.id || null,
                field_name: fieldName,
                fieldName: fieldName,
                item_type: lostData.itemType,
                itemType: lostData.itemType,
                location: lostData.location,
                description: lostData.description.trim(),
                guest_info: lostData.guestInfo || 'Chưa rõ',
                guestInfo: lostData.guestInfo || 'Chưa rõ',
                customer_phone: lostData.customerPhone || '',
                customerPhone: lostData.customerPhone || '',
                status: 'pending',
                reported_by: user?.full_name || 'Nhân viên dọn dẹp',
                reportedBy: user?.full_name || 'Nhân viên dọn dẹp',
                booking_date: lostData.bookingDate || new Date().toLocaleDateString('en-CA'),
                bookingDate: lostData.bookingDate || new Date().toLocaleDateString('en-CA'),
                time: nowTime,
            };

            const res = await createLostFoundItemApi(payload);

            const newItem = {
                id: res?.id || `lost_${Date.now()}`,
                fieldName: fieldName,
                field_name: fieldName,
                itemType: lostData.itemType,
                item_type: lostData.itemType,
                location: lostData.location,
                description: lostData.description.trim(),
                guestInfo: lostData.guestInfo || 'Chưa rõ',
                guest_info: lostData.guestInfo || 'Chưa rõ',
                customerPhone: lostData.customerPhone || '',
                customer_phone: lostData.customerPhone || '',
                bookingDate: lostData.bookingDate || new Date().toLocaleDateString('en-CA'),
                booking_date: lostData.bookingDate || new Date().toLocaleDateString('en-CA'),
                status: 'pending',
                time: nowTime,
                reportedBy: user?.full_name || 'Nhân viên dọn dẹp',
                reported_by: user?.full_name || 'Nhân viên dọn dẹp',
            };

            const updated = [newItem, ...lostFoundItems];
            setLostFoundItems(updated);
            await AsyncStorage.setItem(LOST_KEY, JSON.stringify(updated));

            if (typeof window !== 'undefined' && window.localStorage) {
                try {
                    const syncData = {
                        type: 'lost_item_reported',
                        payload: newItem,
                        timestamp: Date.now(),
                    };
                    window.localStorage.setItem('football_booking_sync_event', JSON.stringify(syncData));
                    window.dispatchEvent(new CustomEvent('football_sync', { detail: syncData }));
                } catch { }
            }

            setShowLostModal(false);
            Alert.alert('Thành công', `Đã lưu đồ bỏ quên tại ${fieldName}! Lễ tân và Quản lý đã nhận thông báo.`);
        } catch (e) {
            console.error('Lỗi khi lưu đồ thất lạc:', e);
            Alert.alert('Lỗi', 'Không thể lưu đồ thất lạc: ' + (e.response?.data ? JSON.stringify(e.response.data) : e.message));
        }
    };

    // Toggle trạng thái bàn giao đồ thất lạc
    const handleToggleReturnLost = async (item) => {
        const nextStatus = item.status === 'returned' ? 'pending' : 'returned';
        const updated = lostFoundItems.map((i) => (i.id === item.id ? { ...i, status: nextStatus } : i));
        setLostFoundItems(updated);
        await AsyncStorage.setItem(LOST_KEY, JSON.stringify(updated));

        if (typeof window !== 'undefined' && window.localStorage) {
            try {
                const syncData = {
                    type: 'lost_item_status_changed',
                    payload: { id: item.id, status: nextStatus },
                    timestamp: Date.now(),
                };
                window.localStorage.setItem('football_booking_sync_event', JSON.stringify(syncData));
                window.dispatchEvent(new CustomEvent('football_sync', { detail: syncData }));
            } catch { }
        }

        try {
            await toggleLostFoundStatusApi(item.id, nextStatus);
        } catch { }

        Alert.alert('Thành công', nextStatus === 'returned' ? 'Đã xác nhận bàn giao đồ trả khách!' : 'Đã chuyển về trạng thái Chưa bàn giao.');
    };

    // Mở Modal Chỉnh sửa đồ thất lạc
    const handleOpenEditLostModal = (item) => {
        setEditingLostItem({
            ...item,
            returnNote: item.return_note || item.returnNote || '',
        });
        setShowEditLostModal(true);
    };

    // Lưu chỉnh sửa đồ thất lạc vào DB
    const handleSaveEditLostItem = async () => {
        if (!editingLostItem) return;
        const updated = lostFoundItems.map((i) => (i.id === editingLostItem.id ? editingLostItem : i));
        setLostFoundItems(updated);
        await AsyncStorage.setItem(LOST_KEY, JSON.stringify(updated));

        if (typeof window !== 'undefined' && window.localStorage) {
            try {
                const syncData = {
                    type: 'lost_item_status_changed',
                    payload: { id: editingLostItem.id, status: editingLostItem.status },
                    timestamp: Date.now(),
                };
                window.localStorage.setItem('football_booking_sync_event', JSON.stringify(syncData));
                window.dispatchEvent(new CustomEvent('football_sync', { detail: syncData }));
            } catch { }
        }

        try {
            if (editingLostItem.id && typeof editingLostItem.id === 'string' && editingLostItem.id.length > 10) {
                await updateLostFoundStatusApi(editingLostItem.id, {
                    status: editingLostItem.status,
                    item_type: editingLostItem.item_type || editingLostItem.itemType,
                    itemType: editingLostItem.item_type || editingLostItem.itemType,
                    location: editingLostItem.location,
                    description: editingLostItem.description,
                    return_note: editingLostItem.return_note || editingLostItem.returnNote,
                    returnNote: editingLostItem.return_note || editingLostItem.returnNote,
                });
            }
        } catch { }

        setShowEditLostModal(false);
        setEditingLostItem(null);
        Alert.alert('Thành công', 'Đã cập nhật thông tin đồ thất lạc!');
    };

    // Xóa bản ghi đồ thất lạc khỏi DB
    const handleDeleteLostItem = (item) => {
        const doDelete = async () => {
            const updated = lostFoundItems.filter((i) => i.id !== item.id);
            setLostFoundItems(updated);
            await AsyncStorage.setItem(LOST_KEY, JSON.stringify(updated));

            try {
                if (item.id && typeof item.id === 'string' && item.id.length > 10) {
                    await deleteLostFoundItemApi(item.id);
                }
            } catch { }

            if (typeof window !== 'undefined' && window.localStorage) {
                try {
                    const syncData = {
                        type: 'lost_item_deleted',
                        payload: { id: item.id },
                        timestamp: Date.now(),
                    };
                    window.localStorage.setItem('football_booking_sync_event', JSON.stringify(syncData));
                    window.localStorage.setItem(LOST_KEY, JSON.stringify(updated));
                    window.dispatchEvent(new CustomEvent('football_sync', { detail: syncData }));
                } catch { }
            }

            Alert.alert('Đã xóa', 'Đã xóa bản ghi đồ khách bỏ quên.');
        };

        Alert.alert('Xác nhận xóa', 'Bạn có chắc muốn xóa bản ghi này?', [
            { text: 'Hủy', style: 'cancel' },
            { text: 'Xóa ngay', style: 'destructive', onPress: doDelete },
        ]);
    };

    // KPI Metrics
    const cleanCount = fields.filter((f) => {
        const s = cleaningStatus[f.id] || cleaningStatus[f.field_name];
        return !s || s.status === 'clean';
    }).length;

    const needsCleanCount = fields.filter((f) => {
        const s = cleaningStatus[f.id] || cleaningStatus[f.field_name];
        return s?.status === 'needs_clean';
    }).length;

    // Đếm số ca/sân đã hoàn tất dọn dẹp hôm nay (chuẩn 100% bản Web Cleaning.jsx)
    const cleanedMatchesTodayCount = fields.reduce((acc, f) => {
        const s = cleaningStatus[f.id] || cleaningStatus[f.field_name];
        const sched = getFieldScheduleInfo(f);
        const sessions = getFieldCleanedSessions(f, s, sched);
        const isFldClean = !s?.status || s.status === 'clean';
        if (isFldClean && (s?.completedAt || s?.cleanedBookingKey || sched.hasEndedBookingToday || sessions.length > 0)) {
            return acc + 1;
        }
        return acc;
    }, 0);

    const pendingLostCount = lostFoundItems.filter((i) => i.status === 'pending' || !i.status).length;
    const returnedLostCount = lostFoundItems.filter((i) => i.status === 'returned').length;

    // Filter fields by search
    const filteredFields = useMemo(() => {
        return fields.filter((f) => {
            const matchesSearch = (f.field_name || '').toLowerCase().includes(searchQuery.toLowerCase());
            if (!matchesSearch) return false;

            const s = cleaningStatus[f.id] || cleaningStatus[f.field_name];
            const status = s?.status || 'clean';

            if (boardSubTab === 'urgent') return status === 'needs_clean';
            return true;
        });
    }, [fields, cleaningStatus, searchQuery, boardSubTab]);

    // Filter Lost Items in tab 'lost_found'
    const filteredLostItems = useMemo(() => {
        return lostFoundItems.filter((item) => {
            const matchStatus =
                lostFilterStatus === 'all' ||
                (lostFilterStatus === 'pending' && (item.status === 'pending' || !item.status)) ||
                (lostFilterStatus === 'returned' && item.status === 'returned');

            const matchQuery =
                !lostSearchQuery.trim() ||
                String(item.itemType || item.item_type || '').toLowerCase().includes(lostSearchQuery.toLowerCase()) ||
                String(item.description || '').toLowerCase().includes(lostSearchQuery.toLowerCase()) ||
                String(item.fieldName || item.field_name || '').toLowerCase().includes(lostSearchQuery.toLowerCase()) ||
                String(item.guestInfo || '').toLowerCase().includes(lostSearchQuery.toLowerCase()) ||
                String(item.customerPhone || '').toLowerCase().includes(lostSearchQuery.toLowerCase()) ||
                String(item.location || '').toLowerCase().includes(lostSearchQuery.toLowerCase());

            return matchStatus && matchQuery;
        });
    }, [lostFoundItems, lostFilterStatus, lostSearchQuery]);

    // ── TÍNH TOÁN DỮ LIỆU PHỤC VỤ TAB THỐNG KÊ CA VỆ SINH (Chuẩn Web CleaningStatsPanel) ──
    const todayISO = useMemo(() => new Date().toLocaleDateString('en-CA'), []);
    const nowTime = useMemo(() => new Date(), []);
    const dayMs = 24 * 60 * 60 * 1000;

    // Format ngày kiểu Việt Nam DD/MM/YYYY
    const formatVN = (d) => {
        if (!d) return '';
        const p = String(d).slice(0, 10).split('-');
        return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
    };

    // Kết hợp cả cleaningHistory (lịch sử nhiều ngày) và cleaningLogs (từ backend DB hôm nay)
    const combinedHistory = useMemo(() => {
        const list = [...cleaningHistory];
        const existingIds = new Set(list.map((h) => String(h.id)));
        cleaningLogs.forEach((log) => {
            const logId = `db_${log.id}`;
            if (!existingIds.has(logId) && !existingIds.has(String(log.id))) {
                list.unshift({
                    id: logId,
                    fieldName: log.fieldName || 'Sân bóng',
                    fieldType: 'Sân cỏ',
                    date: log.rawDate || todayISO,
                    slotTime: log.slotTime || log.time || 'Ca hôm nay',
                    completedAt: log.time || 'Vừa xong',
                    cleanerName: log.cleaner || 'Nhân viên vệ sinh',
                    type: (log.statusText && (log.statusText.includes('khẩn cấp') || log.statusText.includes('gấp'))) ? 'urgent' : 'match',
                    reportedBy: 'Hệ thống DB',
                    reason: log.statusText || 'Đã dọn xong',
                    notes: log.statusText || 'Đã hoàn tất dọn dẹp.',
                    lostItemReported: false,
                });
            }
        });
        return list;
    }, [cleaningHistory, cleaningLogs, todayISO]);

    // Lọc lịch sử theo khoảng thời gian: Hôm nay / Tuần này / Tháng này / Tất cả
    const dateFilteredHistory = useMemo(() => {
        return combinedHistory.filter((item) => {
            if (!item.date) return false;
            const itemDateStr = String(item.date).slice(0, 10);
            if (statsRange === 'day') {
                return itemDateStr === todayISO;
            }
            if (statsRange === 'week') {
                const itemDate = new Date(itemDateStr);
                const diffDays = Math.floor((nowTime - itemDate) / dayMs);
                return diffDays >= 0 && diffDays <= 7;
            }
            if (statsRange === 'month') {
                return itemDateStr.slice(0, 7) === todayISO.slice(0, 7);
            }
            return true;
        });
    }, [combinedHistory, statsRange, todayISO, nowTime]);

    // Lọc tiếp theo sân bóng nếu có chọn
    const filteredHistory = useMemo(() => {
        return dateFilteredHistory.filter((item) => {
            if (statsFieldFilter === 'all') return true;
            return (
                String(item.fieldName || '').toLowerCase().trim() ===
                String(statsFieldFilter).toLowerCase().trim()
            );
        });
    }, [dateFilteredHistory, statsFieldFilter]);

    // KPIs
    const totalCleaned = filteredHistory.length;
    const routineCleaned = filteredHistory.filter((h) => h.type === 'match').length;
    const urgentCleaned = filteredHistory.filter((h) => h.type === 'urgent').length;
    const routinePercent = totalCleaned > 0 ? Math.round((routineCleaned / totalCleaned) * 100) : 0;

    // Đồ khách bỏ quên trong kỳ
    const periodLostItems = useMemo(() => {
        return lostFoundItems.filter((item) => {
            if (!item.bookingDate && !item.booking_date) return true;
            const dStr = String(item.bookingDate || item.booking_date).slice(0, 10);
            if (statsRange === 'day') return dStr === todayISO;
            if (statsRange === 'week') {
                const diff = Math.floor((nowTime - new Date(dStr)) / dayMs);
                return diff >= 0 && diff <= 7;
            }
            if (statsRange === 'month') return dStr.slice(0, 7) === todayISO.slice(0, 7);
            return true;
        }).filter((item) => {
            if (statsFieldFilter === 'all') return true;
            return (
                String(item.fieldName || item.field_name || '').toLowerCase().trim() ===
                String(statsFieldFilter).toLowerCase().trim()
            );
        });
    }, [lostFoundItems, statsRange, statsFieldFilter, todayISO, nowTime]);

    // Tiêu đề khoảng thời gian hiển thị
    const rangeTitle =
        statsRange === 'day'
            ? `Hôm nay (${formatVN(todayISO)})`
            : statsRange === 'week'
                ? '7 ngày gần nhất (Tuần này)'
                : statsRange === 'month'
                    ? `Tháng ${nowTime.getMonth() + 1}/${nowTime.getFullYear()}`
                    : 'Tất cả các ngày';

    // Thống kê theo từng sân bóng
    const pitchStats = useMemo(() => {
        return fields.map((field) => {
            const fHistory = dateFilteredHistory.filter(
                (h) =>
                    String(h.fieldName || '').toLowerCase().trim() ===
                    String(field.field_name || '').toLowerCase().trim()
            );
            const fTotal = fHistory.length;
            const fRoutine = fHistory.filter((h) => h.type === 'match').length;
            const fUrgent = fHistory.filter((h) => h.type === 'urgent').length;
            const latest = fHistory[0] || null;
            const curStatus = cleaningStatus[field.id] || cleaningStatus[field.field_name] || {};
            const isClean = !curStatus.status || curStatus.status === 'clean';

            const currentMins = nowTime.getHours() * 60 + nowTime.getMinutes();
            const isOngoingNow = bookings.some((b) => {
                const matchName =
                    String(b.field || '').toLowerCase().trim() === String(field.field_name || '').toLowerCase().trim() ||
                    String(b.field_id || '') === String(field.id);
                const isToday = String(b.date || b.booking_date || '').slice(0, 10) === todayISO;
                const statusLower = String(b.status || '').toLowerCase();
                if (!matchName || !isToday || statusLower === 'cancelled' || statusLower === 'completed') return false;
                const timeParts = String(b.time || '').split('-');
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
    }, [fields, dateFilteredHistory, cleaningStatus, bookings, todayISO, nowTime, totalCleaned]);

    // Chia sẻ báo cáo thống kê
    const handleShareStats = async () => {
        const report = `BÁO CÁO NĂNG SUẤT VỆ SINH SÂN BÓNG
Kỳ báo cáo: ${rangeTitle}
Sân lọc: ${statsFieldFilter === 'all' ? `Tất cả ${fields.length} sân` : statsFieldFilter}
-----------------------------
Tổng ca đã hoàn thành: ${totalCleaned} ca dọn
Định kỳ đón khách: ${routineCleaned} ca (${routinePercent}%)
Yêu cầu khẩn cấp: ${urgentCleaned} ca
Đồ khách để quên: ${periodLostItems.length} món đồ
Sân sạch sẽ hiện tại: ${cleanCount}/${fields.length} sân`;
        try {
            await Share.share({ message: report, title: 'Báo cáo năng suất vệ sinh sân bóng' });
        } catch {}
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            {/* Top Bar */}
            <View style={styles.topBar}>
                <View style={styles.topBarLeft}>
                    <TouchableOpacity
                        style={styles.iconCircleBtn}
                        onPress={() => {
                            if (navigation && navigation.canGoBack()) navigation.goBack();
                            else if (navigation) navigation.navigate('AdminDashboard');
                        }}
                    >
                        <Ionicons name="arrow-back" size={20} color="#111827" />
                    </TouchableOpacity>
                    <View style={{ marginLeft: 10 }}>
                        <Text style={styles.dashboardEyebrow}>VẬN HÀNH CƠ SỞ › VỆ SINH & DỌN DẸP SÂN</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text style={styles.topBarTitle}>Quản lý Vệ sinh Sân bãi</Text>
                            <View style={styles.proPill}>
                                <Text style={styles.proPillText}>PRO</Text>
                            </View>
                        </View>
                    </View>
                </View>

                <View style={styles.topBarRight}>
                    <TouchableOpacity
                        style={styles.refreshBtn}
                        onPress={onRefresh}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="refresh" size={18} color="#006b2c" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Main Tabs Segmented Control: Sân & Ca Dọn | Thống Kê Ca Vệ Sinh (Chuẩn như trang Quản lý Bảo Trì Sân) */}
            <View style={styles.tabContainer}>
                <TouchableOpacity
                    style={[styles.tabButton, activeMainTab === 'board' && styles.tabButtonActive]}
                    onPress={() => setActiveMainTab('board')}
                    activeOpacity={0.8}
                >
                    <Ionicons
                        name="sparkles-outline"
                        size={17}
                        color={activeMainTab === 'board' ? '#006b2c' : '#64748b'}
                    />
                    <Text
                        style={[
                            styles.tabButtonText,
                            activeMainTab === 'board' && styles.tabButtonTextActive
                        ]}
                    >
                        Sân & Ca Dọn
                    </Text>
                    {needsCleanCount > 0 && (
                        <View style={styles.tabBadge}>
                            <Text style={styles.tabBadgeText}>{needsCleanCount}</Text>
                        </View>
                    )}
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.tabButton, activeMainTab === 'stats' && styles.tabButtonActive]}
                    onPress={() => setActiveMainTab('stats')}
                    activeOpacity={0.8}
                >
                    <Ionicons
                        name="bar-chart-outline"
                        size={17}
                        color={activeMainTab === 'stats' ? '#006b2c' : '#64748b'}
                    />
                    <Text
                        style={[
                            styles.tabButtonText,
                            activeMainTab === 'stats' && styles.tabButtonTextActive
                        ]}
                    >
                        Thống Kê Ca Vệ Sinh
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Nội dung theo Tab chính */}
            {activeMainTab === 'board' ? (
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#006b2c']} />}
                >
                    {/* 3 KPI STAT CARDS (Web lines 927-960) */}
                    <View style={styles.statsGrid}>
                        {/* Thẻ 1: Sân sạch sẽ */}
                        <View style={styles.statCard}>
                            <View style={styles.statCardHeader}>
                                <View style={[styles.statIcon, { backgroundColor: '#dcfce7' }]}>
                                    <Ionicons name="checkmark-circle" size={18} color="#15803d" />
                                </View>
                                <View style={styles.statBadgeGreen}>
                                    <Text style={styles.statBadgeGreenText}>Sẵn sàng đón khách</Text>
                                </View>
                            </View>
                            <Text style={styles.statLabel}>Sân sạch sẽ</Text>
                            <Text style={styles.statValue}>
                                {cleanCount} <Text style={styles.statUnit}>/ {fields.length} sân</Text>
                            </Text>
                        </View>

                        {/* Thẻ 2: Ca đã dọn thành công trong ngày */}
                        <View style={styles.statCard}>
                            <View style={styles.statCardHeader}>
                                <View style={[styles.statIcon, { backgroundColor: '#dcfce7' }]}>
                                    <Ionicons name="checkbox" size={18} color="#15803d" />
                                </View>
                                <View style={styles.statBadgeGreen}>
                                    <Text style={styles.statBadgeGreenText}>Đã hoàn thành</Text>
                                </View>
                            </View>
                            <Text style={styles.statLabel}>Ca đã dọn thành công</Text>
                            <Text style={styles.statValue}>
                                {cleanedMatchesTodayCount} <Text style={styles.statUnit}>ca</Text>
                            </Text>
                        </View>

                        {/* Thẻ 3: Chờ dọn sau ca */}
                        <View style={[styles.statCard, { width: '100%' }]}>
                            <View style={styles.statCardHeader}>
                                <View style={[styles.statIcon, { backgroundColor: '#fee2e2' }]}>
                                    <Ionicons name="alert-circle" size={18} color="#b91c1c" />
                                </View>
                                <View style={styles.statBadgeRed}>
                                    <Text style={styles.statBadgeRedText}>Cần dọn ngay</Text>
                                </View>
                            </View>
                            <Text style={styles.statLabel}>Chờ dọn sau ca</Text>
                            <Text style={styles.statValue}>
                                {needsCleanCount} <Text style={styles.statUnit}>sân</Text>
                            </Text>
                        </View>
                    </View>

                    {/* 3 SUB-TABS: WRAP FOR MOBILE */}
                    <View style={styles.tabsWrap}>
                        {[
                            { key: 'all', label: `Tất cả sân (${fields.length})` },
                            { key: 'urgent', label: `Cần dọn gấp (${needsCleanCount})` },
                            { key: 'lost_found', label: `Đồ khách bỏ quên (${pendingLostCount})` },
                        ].map((tab) => {
                            const isSel = boardSubTab === tab.key;
                            return (
                                <TouchableOpacity
                                    key={tab.key}
                                    style={[styles.tabBtn, isSel && styles.tabBtnActive]}
                                    onPress={() => setBoardSubTab(tab.key)}
                                    activeOpacity={0.8}
                                >
                                    <Text style={[styles.tabBtnText, isSel && styles.tabBtnTextActive]}>
                                        {tab.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    {/* SEARCH BAR (Khi ở tab sân) */}
                    {boardSubTab !== 'lost_found' && (
                        <View style={styles.searchBox}>
                            <Ionicons name="search" size={16} color="#94a3b8" />
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Tìm kiếm sân bóng theo tên..."
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                placeholderTextColor="#94a3b8"
                            />
                            {searchQuery.length > 0 && (
                                <TouchableOpacity onPress={() => setSearchQuery('')}>
                                    <Ionicons name="close-circle" size={16} color="#94a3b8" />
                                </TouchableOpacity>
                            )}
                        </View>
                    )}

                    {/* LOADING */}
                    {loading ? (
                        <View style={styles.centerBox}>
                            <ActivityIndicator size="large" color="#006b2c" />
                            <Text style={{ marginTop: 10, color: '#6b7280', fontSize: 13 }}>Đang tải trạng thái sân bóng...</Text>
                        </View>
                    ) : boardSubTab === 'lost_found' ? (
                        /* ── SUB-TAB: ĐỒ KHÁCH BỎ QUÊN (LOST & FOUND - DỮ LIỆU THỰC TẾ CƠ SỞ DỮ LIỆU) ── */
                        <View style={styles.lostContainer}>
                            {/* Header Panel */}
                            <View style={styles.lostPanelHeader}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.lostPanelTitle}>Danh sách đồ khách để quên trên sân bóng (Lost & Found)</Text>
                                    <Text style={styles.lostPanelSub}>
                                        Ghi nhận từ nhân viên dọn dẹp sau ca đá. Lễ tân liên hệ người đặt sân để bàn giao lại đồ thất lạc.
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    style={styles.addLostBtn}
                                    onPress={() => openLostModal(fields[0])}
                                    activeOpacity={0.85}
                                >
                                    <Ionicons name="add" size={16} color="#ffffff" />
                                    <Text style={styles.addLostBtnText}>Ghi nhận đồ mới</Text>
                                </TouchableOpacity>
                            </View>

                            {/* Search & Sub-Filter Bar */}
                            <View style={styles.lostSearchFilterBox}>
                                <View style={styles.lostSearchInner}>
                                    <Ionicons name="search" size={15} color="#94a3b8" />
                                    <TextInput
                                        style={styles.lostSearchInput}
                                        placeholder="Tìm theo tên đồ, vị trí, tên khách, ngày, sân..."
                                        value={lostSearchQuery}
                                        onChangeText={setLostSearchQuery}
                                        placeholderTextColor="#94a3b8"
                                    />
                                    {lostSearchQuery.length > 0 && (
                                        <TouchableOpacity onPress={() => setLostSearchQuery('')}>
                                            <Ionicons name="close-circle" size={15} color="#94a3b8" />
                                        </TouchableOpacity>
                                    )}
                                </View>

                                {/* Sub-tabs: Tất cả / Chờ trả khách / Đã trả khách */}
                                <View style={styles.subTabsRow}>
                                    {[
                                        { key: 'all', label: `Tất cả (${lostFoundItems.length})` },
                                        { key: 'pending', label: `Chờ trả khách (${pendingLostCount})` },
                                        { key: 'returned', label: `Đã trả khách (${returnedLostCount})` },
                                    ].map((sub) => {
                                        const isSubSel = lostFilterStatus === sub.key;
                                        return (
                                            <TouchableOpacity
                                                key={sub.key}
                                                style={[styles.subTabItem, isSubSel && styles.subTabItemActive]}
                                                onPress={() => setLostFilterStatus(sub.key)}
                                            >
                                                <Text style={[styles.subTabText, isSubSel && styles.subTabTextActive]}>
                                                    {sub.label}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            </View>

                            {/* Danh sách đồ thất lạc thực tế */}
                            {filteredLostItems.length === 0 ? (
                                <View style={styles.emptyCardBox}>
                                    <Ionicons name="bag-check-outline" size={38} color="#94a3b8" />
                                    <Text style={styles.emptyTitle}>Chưa có đồ đạc nào được ghi nhận</Text>
                                    <Text style={styles.emptySub}>Bấm "+ Ghi nhận đồ mới" để thêm đồ khách bỏ quên</Text>
                                </View>
                            ) : (
                                filteredLostItems.map((item) => {
                                    const isPending = item.status === 'pending' || !item.status;
                                    return (
                                        <View key={item.id} style={styles.lostCard}>
                                            <View style={styles.lostHeader}>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.lostItemTitle}>{item.item_type || item.itemType}</Text>
                                                    <Text style={styles.lostSubtitle}>
                                                        Tại: <Text style={{ fontWeight: '700', color: '#0f172a' }}>{item.field_name || item.fieldName}</Text> • {item.location}
                                                    </Text>
                                                </View>
                                                <View style={[styles.lostBadge, isPending ? styles.lostBadgePending : styles.lostBadgeDone]}>
                                                    <Text style={[styles.lostBadgeText, isPending ? { color: '#b91c1c' } : { color: '#15803d' }]}>
                                                        {isPending ? '⏳ Chờ trả khách' : '✅ Đã bàn giao'}
                                                    </Text>
                                                </View>
                                            </View>

                                            <Text style={styles.lostDesc}>{item.description}</Text>

                                            {(item.return_note || item.returnNote) ? (
                                                <View style={styles.returnNoteBox}>
                                                    <Text style={styles.returnNoteText}>Ghi chú bàn giao: {item.return_note || item.returnNote}</Text>
                                                </View>
                                            ) : null}

                                            <View style={styles.lostMetaRow}>
                                                <Text style={styles.lostMetaText}>
                                                    Khách: <Text style={{ fontWeight: '600', color: '#0f172a' }}>{item.guest_info || item.guestInfo || 'Chưa rõ'}</Text>
                                                </Text>
                                                {(item.customer_phone || item.customerPhone) ? (
                                                    <TouchableOpacity
                                                        onPress={() => Linking.openURL(`tel:${item.customer_phone || item.customerPhone}`)}
                                                        style={styles.phoneLink}
                                                    >
                                                        <Ionicons name="call" size={12} color="#0284c7" />
                                                        <Text style={styles.phoneLinkText}>{item.customer_phone || item.customerPhone}</Text>
                                                    </TouchableOpacity>
                                                ) : null}
                                            </View>

                                            {/* Actions: Bàn giao khách, Chỉnh sửa, Xóa */}
                                            <View style={styles.lostCardFooter}>
                                                <TouchableOpacity
                                                    style={[styles.returnToggleBtn, isPending ? styles.returnBtnPending : styles.returnBtnDone]}
                                                    onPress={() => handleToggleReturnLost(item)}
                                                    activeOpacity={0.8}
                                                >
                                                    <Ionicons
                                                        name={isPending ? 'checkmark-circle' : 'repeat-outline'}
                                                        size={15}
                                                        color={isPending ? '#15803d' : '#64748b'}
                                                    />
                                                    <Text style={[styles.returnToggleText, isPending ? { color: '#15803d' } : { color: '#64748b' }]}>
                                                        {isPending ? 'Bàn giao cho khách' : 'Chuyển về chưa bàn giao'}
                                                    </Text>
                                                </TouchableOpacity>

                                                <View style={{ flexDirection: 'row', gap: 6 }}>
                                                    <TouchableOpacity
                                                        style={styles.lostIconBtn}
                                                        onPress={() => handleOpenEditLostModal(item)}
                                                    >
                                                        <Ionicons name="create-outline" size={15} color="#475569" />
                                                    </TouchableOpacity>

                                                    <TouchableOpacity
                                                        style={[styles.lostIconBtn, { backgroundColor: '#fee2e2' }]}
                                                        onPress={() => handleDeleteLostItem(item)}
                                                    >
                                                        <Ionicons name="trash-outline" size={15} color="#b91c1c" />
                                                    </TouchableOpacity>
                                                </View>
                                            </View>
                                        </View>
                                    );
                                })
                            )}
                        </View>
                    ) : (
                        /* ── SUB-TAB: DANH SÁCH SÂN VỆ SINH ── */
                        <View style={styles.pitchList}>
                            {filteredFields.map((field) => {
                                const current = cleaningStatus[field.id] || cleaningStatus[field.field_name] || { status: 'clean' };
                                const sched = getFieldScheduleInfo(field);
                                const isFieldNeedClean = current.status === 'needs_clean' || sched.needsCleanAfterMatch;
                                const isClean = !isFieldNeedClean && current.status !== 'in_progress';
                                const isInProgress = current.status === 'in_progress';
                                const cleanedSessions = getFieldCleanedSessions(field, current, sched);
                                const showDoneButton = sched.showDoneButton;

                                // NÚT ĐỒ QUÊN Ở TỪNG SÂN: HIỂN THỊ KHI ĐÃ DỌN XONG
                                const hasCleanedSession = cleanedSessions.length > 0 || Boolean(current.cleanedBookingKey) || Boolean(current.isCleanedToday);
                                const showLostButtonOnPitch = !showDoneButton && hasCleanedSession;

                                return (
                                    <View key={field.id} style={styles.pitchCard}>
                                        {/* 1. Header thẻ sân */}
                                        <View style={styles.pitchHeader}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                                                <View style={styles.soccerIconBox}>
                                                    <Ionicons name="football" size={16} color="#006b2c" />
                                                </View>
                                                <View>
                                                    <Text style={styles.pitchName}>{field.field_name}</Text>
                                                    <Text style={styles.pitchType}>{field.field_type || 'Sân cỏ nhân tạo'}</Text>
                                                </View>
                                            </View>

                                            {/* Status badge */}
                                            <View
                                                style={[
                                                    styles.statusBadge,
                                                    isFieldNeedClean ? styles.badgeUrgent : isClean ? styles.badgeClean : styles.badgeProgress,
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.statusBadgeText,
                                                        isFieldNeedClean ? styles.textUrgent : isClean ? styles.textClean : styles.textProgress,
                                                    ]}
                                                >
                                                    {isFieldNeedClean ? 'Cần dọn gấp' : isInProgress ? 'Đang dọn' : 'Sạch sẽ'}
                                                </Text>
                                            </View>
                                        </View>

                                        {/* 2. Banner Thông tin ca tiếp theo hoặc Trạng thái đã dọn sạch sẽ */}
                                        {isFieldNeedClean ? (
                                            <View style={[styles.countdownBanner, { backgroundColor: '#fff1f2', borderColor: '#fecdd3', padding: 10 }]}>
                                                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                                                    <Ionicons name="warning" size={18} color="#dc2626" style={{ marginTop: 2 }} />
                                                    <View style={{ flex: 1 }}>
                                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                                                            <Text style={{ fontSize: 13, fontWeight: '700', color: '#991b1b' }}>
                                                                {sched.recentEndedBooking?.time || current.completedMatch?.time
                                                                    ? `Ca ${sched.recentEndedBooking?.time || current.completedMatch?.time} — Báo dọn gấp!`
                                                                    : 'Báo dọn vệ sinh khẩn cấp!'}
                                                            </Text>
                                                            <View style={{ backgroundColor: '#fee2e2', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5 }}>
                                                                <Text style={{ fontSize: 11, fontWeight: '700', color: '#991b1b' }}>
                                                                    Giờ báo: {current.reportedTime || current.start_time || sched.recentEndedBooking?.end_time || 'Vừa xong'}
                                                                </Text>
                                                            </View>
                                                        </View>

                                                        <Text style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
                                                            Người báo: <Text style={{ fontWeight: '700', color: '#1e293b' }}>{current.reportedBy || current.cleanerName || 'Quản lý đặt sân'}</Text>
                                                            {(sched.recentEndedBooking?.name || current.completedMatch?.name) ? (
                                                                <Text> • Khách: <Text style={{ fontWeight: '700', color: '#1e293b' }}>{sched.recentEndedBooking?.name || current.completedMatch?.name}</Text></Text>
                                                            ) : null}
                                                        </Text>

                                                        <View style={{ backgroundColor: '#fef2f2', padding: 6, borderRadius: 6, borderWidth: 1, borderColor: '#fca5a5', borderStyle: 'dashed', marginTop: 5 }}>
                                                            <Text style={{ fontSize: 12, color: '#b91c1c' }}>
                                                                Tình trạng: <Text style={{ fontWeight: '700' }}>{current.notes || current.status_text || current.completedMatch?.reason || 'Cần vệ sinh mặt sân & thu gom rác'}</Text>
                                                            </Text>
                                                        </View>
                                                    </View>
                                                </View>
                                            </View>
                                        ) : sched.nextBooking ? (
                                            <View style={styles.readyBanner}>
                                                <Ionicons name="checkmark-circle" size={16} color="#15803d" />
                                                <Text style={styles.readyBannerText}>
                                                    Đã dọn sạch sẽ - Chờ ca tới: {sched.nextBooking.time}
                                                </Text>
                                            </View>
                                        ) : (
                                            <View style={styles.readyBanner}>
                                                <Ionicons name="checkmark-circle" size={16} color="#15803d" />
                                                <Text style={styles.readyBannerText}>Đã dọn sạch sẽ - Sẵn sàng đón khách</Text>
                                            </View>
                                        )}

                                        {/* 3. Footer Toolbar Buttons */}
                                        <View style={styles.pitchToolbar}>
                                            {/* Nút 1: Xem chi tiết */}
                                            <TouchableOpacity
                                                style={[styles.toolbarBtn, styles.btnDetail]}
                                                onPress={() => openDetailModal(field)}
                                                activeOpacity={0.8}
                                            >
                                                <Ionicons name="eye-outline" size={14} color="#0f172a" />
                                                <Text style={styles.btnDetailText}>Xem chi tiết</Text>
                                            </TouchableOpacity>

                                            {/* Nút 2: Đã dọn xong - Hiển thị khi sân cần dọn */}
                                            {showDoneButton && (
                                                <TouchableOpacity
                                                    style={[styles.toolbarBtn, styles.btnDone]}
                                                    onPress={() => handleUpdateStatus(field.id, field.field_name, 'clean')}
                                                    activeOpacity={0.85}
                                                >
                                                    <Ionicons name="checkmark-circle" size={14} color="#ffffff" />
                                                    <Text style={styles.btnDoneText}>Đã dọn xong</Text>
                                                </TouchableOpacity>
                                            )}

                                            {/* Nút 3: Đồ quên - CHỈ KHI SÂN ĐÃ DỌN THÀNH CÔNG ÍT NHẤT 1 CA HÔM NAY MỚI HIỂN THỊ */}
                                            {showLostButtonOnPitch && (
                                                <TouchableOpacity
                                                    style={[styles.toolbarBtn, styles.btnLost]}
                                                    onPress={() => openLostModal(field)}
                                                    activeOpacity={0.8}
                                                >
                                                    <Ionicons name="briefcase-outline" size={14} color="#0284c7" />
                                                    <Text style={styles.btnLostText}>Đồ quên</Text>
                                                </TouchableOpacity>
                                            )}

                                            {/* Nút 4: Báo hỏng */}
                                            <TouchableOpacity
                                                style={[styles.toolbarBtn, styles.btnReport]}
                                                onPress={() => openReportModal(field)}
                                                activeOpacity={0.8}
                                            >
                                                <Ionicons name="construct-outline" size={14} color="#b45309" />
                                                <Text style={styles.btnReportText}>Báo hỏng</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    )}

                    {/* 4. NHẬT KÝ VỆ SINH SÂN HÔM NAY (Khi ở boardSubTab !== 'lost_found') */}
                    {boardSubTab !== 'lost_found' && (
                        <View style={styles.logsCard}>
                            <View style={styles.logsHeader}>
                                <Text style={styles.logsTitle}>Nhật ký vệ sinh sân hôm nay</Text>
                                <Text style={styles.logsSubtitle}>Ghi nhận tự động</Text>
                            </View>

                            {cleaningLogs.length === 0 ? (
                                <View style={styles.emptyLogsBox}>
                                    <Ionicons name="document-text-outline" size={24} color="#94a3b8" />
                                    <Text style={styles.emptyLogsText}>Chưa có lượt dọn dẹp nào được ghi nhận hôm nay</Text>
                                </View>
                            ) : (
                                cleaningLogs.map((log) => (
                                    <View key={log.id} style={styles.logRow}>
                                        <View style={{ width: 55 }}>
                                            <Text style={styles.logTime}>{log.time}</Text>
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.logFieldName}>{log.fieldName}</Text>
                                            <Text style={styles.logStatusText}>{log.statusText}</Text>
                                        </View>
                                        <Text style={styles.logCleaner}>{log.cleaner}</Text>
                                    </View>
                                ))
                            )}
                        </View>
                    )}

                    <View style={{ height: 40 }} />
                </ScrollView>
            ) : (
                /* ── TAB 2: THỐNG KÊ CA VỆ SINH (TƯƠNG ĐƯƠNG CLEANINGSTATSPANEL TRÊN WEB) ── */
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#006b2c']} />}
                >
                    {/* Control Card Header */}
                    <View style={styles.statsControlCard}>
                        <View style={styles.statsBadgeTag}>
                            <Ionicons name="sparkles" size={12} color="#006b2c" />
                            <Text style={styles.statsBadgeTagText}>BÁO CÁO NĂNG SUẤT VỆ SINH</Text>
                        </View>
                        <Text style={styles.statsControlTitle}>Thống kê số ca đã dọn dẹp</Text>
                        <Text style={styles.statsControlDesc}>
                            Theo dõi khối lượng công việc và hiệu suất hoàn thành của đội ngũ nhân viên vệ sinh bãi sân cỏ theo <Text style={{ fontWeight: '700', color: '#0f172a' }}>{rangeTitle}</Text>.
                        </Text>
                    </View>

                    {/* Bộ lọc thời gian */}
                    <View style={styles.filterGroup}>
                        <Text style={styles.filterGroupLabel}>Khoảng thời gian:</Text>
                        <View style={styles.rangePillRow}>
                            {[
                                { key: 'day', label: 'Hôm nay' },
                                { key: 'week', label: 'Tuần này' },
                                { key: 'month', label: 'Tháng này' },
                                { key: 'all', label: 'Tất cả' }
                            ].map((tab) => (
                                <TouchableOpacity
                                    key={tab.key}
                                    style={[
                                        styles.rangePill,
                                        statsRange === tab.key && styles.rangePillActive
                                    ]}
                                    onPress={() => setStatsRange(tab.key)}
                                    activeOpacity={0.8}
                                >
                                    <Text
                                        style={[
                                            styles.rangePillText,
                                            statsRange === tab.key && styles.rangePillTextActive
                                        ]}
                                    >
                                        {tab.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* Bộ lọc sân bóng */}
                    <View style={styles.filterGroup}>
                        <Text style={styles.filterGroupLabel}>Lọc theo sân:</Text>
                        <TouchableOpacity
                            style={styles.fieldDropdownBtn}
                            onPress={() => setShowFieldSelectModal(true)}
                            activeOpacity={0.8}
                        >
                            <View style={styles.fieldDropdownLeft}>
                                <Ionicons
                                    name="football-outline"
                                    size={16}
                                    color={statsFieldFilter !== 'all' ? '#006b2c' : '#475569'}
                                />
                                <Text
                                    style={[
                                        styles.fieldDropdownText,
                                        statsFieldFilter !== 'all' && styles.fieldDropdownTextActive
                                    ]}
                                    numberOfLines={1}
                                >
                                    {statsFieldFilter === 'all'
                                        ? `Tất cả sân bóng (${fields.length} sân)`
                                        : statsFieldFilter}
                                </Text>
                            </View>
                            <View style={styles.fieldDropdownRight}>
                                {statsFieldFilter !== 'all' && (
                                    <TouchableOpacity
                                        onPress={() => setStatsFieldFilter('all')}
                                        style={{ marginRight: 6 }}
                                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                    >
                                        <Ionicons name="close-circle" size={16} color="#94a3b8" />
                                    </TouchableOpacity>
                                )}
                                <Ionicons name="chevron-down" size={16} color="#64748b" />
                            </View>
                        </TouchableOpacity>
                    </View>

                    {/* 4 KPI CARDS VỆ SINH (Chuẩn Web CleaningStatsPanel) */}
                    <View style={styles.statsKpiGrid}>
                        {/* KPI 1: Năng suất tổng */}
                        <View style={[styles.statsKpiCard, { borderColor: '#c084fc', backgroundColor: '#faf5ff' }]}>
                            <View style={styles.statsKpiTopRow}>
                                <View style={[styles.statsKpiIconBox, { backgroundColor: '#f3e8ff' }]}>
                                    <Ionicons name="sparkles" size={15} color="#9333ea" />
                                </View>
                                <View style={[styles.statsKpiTagChip, { backgroundColor: '#f3e8ff' }]}>
                                    <Text style={[styles.statsKpiTagChipText, { color: '#7e22ce' }]}>Tổng ca</Text>
                                </View>
                            </View>
                            <Text style={[styles.statsKpiValue, { color: '#7e22ce' }]}>
                                {totalCleaned} <Text style={{ fontSize: 13, fontWeight: '600' }}>ca</Text>
                            </Text>
                            <Text style={styles.statsKpiLabel}>Tổng số ca đã dọn thành công</Text>
                            <Text style={styles.statsKpiSub}>Áp dụng cho: {rangeTitle}</Text>
                        </View>

                        {/* KPI 2: Đón khách định kỳ */}
                        <View style={[styles.statsKpiCard, { borderColor: '#86efac', backgroundColor: '#f0fdf4' }]}>
                            <View style={styles.statsKpiTopRow}>
                                <View style={[styles.statsKpiIconBox, { backgroundColor: '#dcfce7' }]}>
                                    <Ionicons name="calendar-outline" size={15} color="#16a34a" />
                                </View>
                                <View style={[styles.statsKpiTagChip, { backgroundColor: '#dcfce7' }]}>
                                    <Text style={[styles.statsKpiTagChipText, { color: '#15803d' }]}>Định kỳ</Text>
                                </View>
                            </View>
                            <Text style={[styles.statsKpiValue, { color: '#15803d' }]}>
                                {routineCleaned} <Text style={{ fontSize: 13, fontWeight: '600' }}>ca</Text>
                            </Text>
                            <Text style={styles.statsKpiLabel}>Dọn đón khách định kỳ</Text>
                            <Text style={styles.statsKpiSub}>Chiếm {routinePercent}% tổng lượt</Text>
                        </View>

                        {/* KPI 3: Khẩn cấp */}
                        <View style={[styles.statsKpiCard, { borderColor: '#fca5a5', backgroundColor: '#fff1f2' }]}>
                            <View style={styles.statsKpiTopRow}>
                                <View style={[styles.statsKpiIconBox, { backgroundColor: '#fee2e2' }]}>
                                    <Ionicons name="alert-circle" size={15} color="#dc2626" />
                                </View>
                                <View style={[styles.statsKpiTagChip, { backgroundColor: '#fee2e2' }]}>
                                    <Text style={[styles.statsKpiTagChipText, { color: '#b91c1c' }]}>Khẩn cấp</Text>
                                </View>
                            </View>
                            <Text style={[styles.statsKpiValue, { color: '#b91c1c' }]}>
                                {urgentCleaned} <Text style={{ fontSize: 13, fontWeight: '600' }}>ca</Text>
                            </Text>
                            <Text style={styles.statsKpiLabel}>Yêu cầu dọn khẩn cấp</Text>
                            <Text style={styles.statsKpiSub}>Sự cố đổ nước, rác giải đấu</Text>
                        </View>

                        {/* KPI 4: Đồ khách để quên */}
                        <View style={[styles.statsKpiCard, { borderColor: '#93c5fd', backgroundColor: '#eff6ff' }]}>
                            <View style={styles.statsKpiTopRow}>
                                <View style={[styles.statsKpiIconBox, { backgroundColor: '#dbeafe' }]}>
                                    <Ionicons name="briefcase-outline" size={15} color="#2563eb" />
                                </View>
                                <View style={[styles.statsKpiTagChip, { backgroundColor: '#dbeafe' }]}>
                                    <Text style={[styles.statsKpiTagChipText, { color: '#1d4ed8' }]}>Bàn giao</Text>
                                </View>
                            </View>
                            <Text style={[styles.statsKpiValue, { color: '#1d4ed8' }]}>
                                {periodLostItems.length} <Text style={{ fontSize: 13, fontWeight: '600' }}>món</Text>
                            </Text>
                            <Text style={styles.statsKpiLabel}>Đồ để quên được phát hiện</Text>
                            <Text style={styles.statsKpiSub}>Lưu giữ tại kho Lost & Found</Text>
                        </View>
                    </View>

                    {/* Nút chia sẻ báo cáo */}
                    <TouchableOpacity
                        style={styles.shareReportBtn}
                        onPress={handleShareStats}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="share-social-outline" size={17} color="#ffffff" />
                        <Text style={styles.shareReportBtnText}>Chia sẻ báo cáo thống kê vệ sinh</Text>
                    </TouchableOpacity>

                    {/* BẢNG THỐNG KÊ THEO TỪNG SÂN BÓNG */}
                    <View style={styles.statsSectionCard}>
                        <View style={styles.statsSectionHeader}>
                            <View style={{ flex: 1 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <Ionicons name="list" size={16} color="#006b2c" />
                                    <Text style={styles.statsSectionTitle}>Thống kê số ca đã dọn theo từng sân</Text>
                                </View>
                                <Text style={styles.statsSectionSub}>
                                    So sánh khối lượng ca dọn giữa các sân trong {rangeTitle}
                                </Text>
                            </View>
                            <View style={styles.sectionBadgeCount}>
                                <Text style={styles.sectionBadgeCountText}>{pitchStats.length} sân</Text>
                            </View>
                        </View>

                        {pitchStats.map((item) => {
                            return (
                                <View key={item.field.id} style={styles.statsPitchRow}>
                                    <View style={styles.statsPitchTop}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                                            <View style={styles.statsPitchIconBox}>
                                                <Ionicons name="football" size={15} color="#006b2c" />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.statsPitchName}>{item.field.field_name}</Text>
                                                <Text style={styles.statsPitchType}>{item.field.field_type || 'Sân cỏ nhân tạo'}</Text>
                                            </View>
                                        </View>

                                        <View style={styles.statsPitchCountBadge}>
                                            <Ionicons name="checkmark-done" size={13} color="#006b2c" />
                                            <Text style={styles.statsPitchCountText}>
                                                <Text style={{ fontWeight: '800', color: '#006b2c' }}>{item.total}</Text> ca
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Progress bar % */}
                                    <View style={styles.statsPitchProgressWrap}>
                                        <View style={styles.statsPitchProgressBar}>
                                            <View
                                                style={[
                                                    styles.statsPitchProgressFill,
                                                    { width: `${Math.max(item.percentage, 4)}%` }
                                                ]}
                                            />
                                        </View>
                                        <Text style={styles.statsPitchProgressText}>{item.percentage}%</Text>
                                    </View>

                                    {/* Phân loại & Ca gần nhất & Trạng thái */}
                                    <View style={styles.statsPitchTagsRow}>
                                        <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap', flex: 1 }}>
                                            <View style={[styles.statsPitchTag, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}>
                                                <Text style={[styles.statsPitchTagText, { color: '#16a34a' }]}>Định kỳ: {item.routine}</Text>
                                            </View>
                                            {item.urgent > 0 && (
                                                <View style={[styles.statsPitchTag, { backgroundColor: '#fee2e2', borderColor: '#fca5a5' }]}>
                                                    <Text style={[styles.statsPitchTagText, { color: '#dc2626' }]}>Khẩn cấp: {item.urgent}</Text>
                                                </View>
                                            )}
                                        </View>

                                        {/* Status Pill */}
                                        <View
                                            style={[
                                                styles.statsPitchStatusPill,
                                                item.isOngoingNow ? { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' } :
                                                !item.isClean && item.curStatus.status === 'in_progress' ? { backgroundColor: '#fef3c7', borderColor: '#fde68a' } :
                                                !item.isClean || item.curStatus.status === 'needs_clean' ? { backgroundColor: '#fee2e2', borderColor: '#fca5a5' } :
                                                { backgroundColor: '#dcfce7', borderColor: '#bbf7d0' }
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.statsPitchStatusText,
                                                    item.isOngoingNow ? { color: '#2563eb' } :
                                                    !item.isClean && item.curStatus.status === 'in_progress' ? { color: '#b45309' } :
                                                    !item.isClean || item.curStatus.status === 'needs_clean' ? { color: '#b91c1c' } :
                                                    { color: '#15803d' }
                                                ]}
                                            >
                                                {item.isOngoingNow ? 'Đang thi đấu' :
                                                 !item.isClean && item.curStatus.status === 'in_progress' ? 'Đang dọn' :
                                                 !item.isClean || item.curStatus.status === 'needs_clean' ? 'Cần dọn' :
                                                 'Sạch sẽ'}
                                            </Text>
                                        </View>
                                    </View>

                                    {item.latest ? (
                                        <Text style={styles.statsPitchLatestText}>
                                            Ca gần nhất: <Text style={{ fontWeight: '700', color: '#0f172a' }}>Ca {item.latest.slotTime}</Text> ({item.latest.completedAt}, {formatVN(item.latest.date)}) • {item.latest.cleanerName}
                                        </Text>
                                    ) : null}
                                </View>
                            );
                        })}
                    </View>

                    {/* NHẬT KÝ CHI TIẾT TỪNG CA DỌN ĐÃ HOÀN TẤT */}
                    <View style={styles.statsSectionCard}>
                        <View style={styles.statsSectionHeader}>
                            <View style={{ flex: 1 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <Ionicons name="receipt-outline" size={16} color="#006b2c" />
                                    <Text style={styles.statsSectionTitle}>Nhật ký ca dọn hoàn tất ({filteredHistory.length})</Text>
                                </View>
                                <Text style={styles.statsSectionSub}>
                                    Chi tiết từng lượt dọn dẹp ghi nhận trong {rangeTitle}
                                </Text>
                            </View>
                        </View>

                        {filteredHistory.length === 0 ? (
                            <View style={styles.emptyContainer}>
                                <Ionicons name="clipboard-outline" size={40} color="#cbd5e1" />
                                <Text style={styles.emptyText}>Chưa có ca dọn nào trong khoảng thời gian này</Text>
                            </View>
                        ) : (
                            filteredHistory.map((h, idx) => (
                                <View key={h.id || idx} style={styles.historyCard}>
                                    <View style={styles.historyHeader}>
                                        <View style={{ flex: 1 }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                <Text style={styles.historyField}>{h.fieldName}</Text>
                                                <View style={[styles.historySlotBadge, h.type === 'urgent' && { backgroundColor: '#fee2e2' }]}>
                                                    <Text style={[styles.historySlotBadgeText, h.type === 'urgent' && { color: '#b91c1c' }]}>
                                                        Ca: {h.slotTime}
                                                    </Text>
                                                </View>
                                            </View>
                                        </View>
                                        <View style={{ alignItems: 'flex-end', gap: 2 }}>
                                            <Text style={styles.historyTimeBadge}>Xong lúc {h.completedAt}</Text>
                                            <Text style={styles.historyDateBadge}>{formatVN(h.date)}</Text>
                                        </View>
                                    </View>

                                    <Text style={styles.historyDesc}>{h.notes || 'Đã kiểm tra và dọn dẹp sạch sẽ đúng tiêu chuẩn.'}</Text>

                                    <View style={styles.historyFooter}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                            <Ionicons name="person-outline" size={12} color="#64748b" />
                                            <Text style={styles.historyCleaner}>
                                                Thực hiện: <Text style={{ fontWeight: '700', color: '#0f172a' }}>{h.cleanerName || 'Nhân viên vệ sinh'}</Text>
                                            </Text>
                                        </View>
                                        <View style={[styles.historyReporterTag, h.type === 'urgent' && { backgroundColor: '#fee2e2' }]}>
                                            <Text style={[styles.historyReporterTagText, h.type === 'urgent' && { color: '#b91c1c' }]}>
                                                {h.type === 'urgent' ? `Báo gấp (${h.reportedBy || 'Quản lý'})` : (h.reportedBy || 'Theo lịch đặt')}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            ))
                        )}
                    </View>

                    <View style={{ height: 40 }} />
                </ScrollView>
            )}

            {/* MODAL 1: XEM CHI TIẾT SÂN */}
            <Modal
                visible={showDetailModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowDetailModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCardWrapper}>
                        {detailField && (() => {
                            const current = cleaningStatus[detailField.id] || cleaningStatus[detailField.field_name] || { status: 'clean' };
                            const sched = getFieldScheduleInfo(detailField);
                            const isFieldNeedClean = current.status === 'needs_clean' || sched.needsCleanAfterMatch;
                            const isClean = !isFieldNeedClean && current.status !== 'in_progress';
                            const isInProgress = current.status === 'in_progress';
                            const detailCleanedSessions = getFieldCleanedSessions(detailField, current, sched);
                            const showDetailDoneButton = sched.showDoneButton;
                            const showDetailLostButton = !showDetailDoneButton && detailCleanedSessions.length > 0;

                            return (
                                <>
                                    <View style={styles.modalHeader}>
                                        <View style={{ flex: 1 }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                                <Text style={styles.modalMainHeader}>{detailField.field_name}</Text>
                                                <View style={[styles.statusBadge, isFieldNeedClean ? styles.badgeUrgent : isClean ? styles.badgeClean : styles.badgeProgress]}>
                                                    <Text style={[styles.statusBadgeText, isFieldNeedClean ? styles.textUrgent : isClean ? styles.textClean : styles.textProgress]}>
                                                        {isFieldNeedClean ? 'Cần dọn gấp' : isInProgress ? 'Đang dọn' : 'Sạch sẽ'}
                                                    </Text>
                                                </View>
                                            </View>
                                            <Text style={styles.modalSubHeader}>
                                                {detailField.field_type || 'Sân cỏ nhân tạo'} • {isFieldNeedClean ? 'Ca vừa kết thúc, cần dọn gấp' : isClean ? 'Sân sạch sẽ, sẵn sàng đón khách' : 'Đang dọn dẹp'}
                                            </Text>
                                        </View>
                                        <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowDetailModal(false)}>
                                            <Ionicons name="close" size={20} color="#111827" />
                                        </TouchableOpacity>
                                    </View>

                                    <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
                                        {/* 1. Ngày đặt */}
                                        <View style={styles.detailDateRow}>
                                            <Ionicons name="calendar-outline" size={14} color="#64748b" />
                                            <Text style={styles.detailDateText}>
                                                Ngày đặt: <Text style={{ fontWeight: '700', color: '#0f172a' }}>{sched.todayFormatted}</Text>
                                            </Text>
                                        </View>

                                        {/* 2. Hai khối song song: Ca tiếp theo / Ca vừa kết thúc & Thông tin các ca đã dọn xong */}
                                        <View style={styles.detailGridRow}>
                                            {/* Ô BÊN TRÁI: Ca thi đấu tiếp theo hoặc Ca vừa kết thúc cần dọn */}
                                            <View style={styles.detailMatchCard}>
                                                <View style={styles.detailCardHead}>
                                                    <Ionicons name={isFieldNeedClean ? "warning" : "alarm-outline"} size={14} color={isFieldNeedClean ? "#dc2626" : "#0284c7"} />
                                                    <Text style={[styles.detailCardHeadText, isFieldNeedClean && { color: "#dc2626" }]}>
                                                        {isFieldNeedClean ? "Ca vừa kết thúc (Cần dọn)" : "Ca thi đấu tiếp theo"}
                                                    </Text>
                                                </View>
                                                {isFieldNeedClean ? (
                                                    <View style={{ marginTop: 6 }}>
                                                        <Text style={[styles.detailMatchSlot, { color: "#991b1b" }]}>
                                                            {sched.recentEndedBooking?.time || current.completedMatch?.time || "Hoàn thành"}
                                                        </Text>
                                                        <View style={[styles.detailCountdownPill, { backgroundColor: "#fee2e2", borderColor: "#fca5a5" }]}>
                                                            <Ionicons name="trash-outline" size={12} color="#dc2626" />
                                                            <Text style={[styles.detailCountdownPillText, { color: "#dc2626", fontWeight: "700" }]}>
                                                                Cần dọn mặt sân &amp; nhặt rác
                                                            </Text>
                                                        </View>
                                                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                                                            <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                                                                <Ionicons name="person" size={12} color="#64748b" />
                                                                <Text style={{ fontSize: 11, fontWeight: "700", color: "#0f172a" }}>
                                                                    {sched.recentEndedBooking?.name || current.completedMatch?.name || "Khách đặt sân"}
                                                                </Text>
                                                            </View>
                                                            {(sched.recentEndedBooking?.phone || current.completedMatch?.phone) ? (
                                                                <TouchableOpacity
                                                                    onPress={() => Linking.openURL(`tel:${sched.recentEndedBooking?.phone || current.completedMatch?.phone}`)}
                                                                    style={{ flexDirection: "row", alignItems: "center", gap: 3 }}
                                                                >
                                                                    <Ionicons name="call" size={11} color="#0284c7" />
                                                                    <Text style={styles.detailMatchPhone}>
                                                                        {sched.recentEndedBooking?.phone || current.completedMatch?.phone}
                                                                    </Text>
                                                                </TouchableOpacity>
                                                            ) : null}
                                                        </View>
                                                        {sched.nextBooking && (
                                                            <Text style={{ fontSize: 11, color: "#475569", marginTop: 6 }}>
                                                                Ca kế tiếp hôm nay: <Text style={{ fontWeight: "700" }}>{sched.nextBooking.time}</Text>
                                                            </Text>
                                                        )}
                                                    </View>
                                                ) : sched.nextBooking ? (
                                                    <View style={{ marginTop: 6 }}>
                                                        <Text style={styles.detailMatchSlot}>{sched.nextBooking.time}</Text>

                                                        <View style={[styles.detailCountdownPill, { backgroundColor: '#dcfce7', borderColor: '#bbf7d0' }]}>
                                                            <Ionicons name="checkmark-circle" size={12} color="#15803d" />
                                                            <Text style={[styles.detailCountdownPillText, { color: '#15803d' }]}>
                                                                Đã dọn sạch sẽ {sched.nextBooking.minutesLeft > 0 ? `(Còn ${sched.nextBooking.minutesLeft} phút nữa vào sân)` : '(Sẵn sàng đón ca này)'}
                                                            </Text>
                                                        </View>

                                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                                                                <Ionicons name="person" size={12} color="#64748b" />
                                                                <Text style={{ fontSize: 11, fontWeight: '700', color: '#0f172a' }}>
                                                                    {sched.nextBooking.name || 'Khách đặt sân'}
                                                                </Text>
                                                            </View>
                                                            {sched.nextBooking.phone ? (
                                                                <TouchableOpacity
                                                                    onPress={() => Linking.openURL(`tel:${sched.nextBooking.phone}`)}
                                                                    style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
                                                                >
                                                                    <Ionicons name="call" size={11} color="#0284c7" />
                                                                    <Text style={styles.detailMatchPhone}>{sched.nextBooking.phone}</Text>
                                                                </TouchableOpacity>
                                                            ) : null}
                                                        </View>
                                                    </View>
                                                ) : (
                                                    <View style={{ marginTop: 8 }}>
                                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                                                            <Ionicons name="checkmark-circle" size={16} color="#059669" />
                                                            <Text style={{ fontSize: 12, color: '#059669', fontWeight: '700' }}>
                                                                Hôm nay không còn ca nào
                                                            </Text>
                                                        </View>
                                                        <Text style={{ fontSize: 11, color: '#475569', lineHeight: 15 }}>
                                                            Sân đã dọn dẹp sạch sẽ, sẵn sàng đón khách hoặc nhận ca mới.
                                                        </Text>
                                                    </View>
                                                )}
                                            </View>

                                            {/* Ô BÊN PHẢI: Thông tin các ca đã dọn xong */}
                                            <View style={styles.detailMatchCard}>
                                                <View style={styles.detailCardHead}>
                                                    <Ionicons name="checkmark-done" size={14} color="#059669" />
                                                    <Text style={[styles.detailCardHeadText, { color: '#059669' }]}>Thông tin các ca đã dọn xong</Text>
                                                </View>

                                                {detailCleanedSessions.length > 0 ? (
                                                    <View style={{ marginTop: 6 }}>
                                                        {detailCleanedSessions.map((item, idx) => (
                                                            <View key={item.id || idx} style={[styles.cleanedSessionCard, item.type === 'urgent' && { borderColor: '#fca5a5', backgroundColor: '#fff1f2' }]}>
                                                                <View style={styles.cleanedSessionTop}>
                                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
                                                                        <Ionicons
                                                                            name={item.type === 'urgent' ? "alert-circle" : "checkmark-circle"}
                                                                            size={14}
                                                                            color={item.type === 'urgent' ? "#dc2626" : "#15803d"}
                                                                        />
                                                                        <Text style={[styles.cleanedSessionTitle, item.type === 'urgent' && { color: '#991b1b' }]}>
                                                                            {formatSessionTitle(item.time)}
                                                                        </Text>
                                                                        {item.type === 'urgent' && (
                                                                            <View style={{ backgroundColor: '#fee2e2', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, marginLeft: 4 }}>
                                                                                <Text style={{ fontSize: 9, fontWeight: '700', color: '#b91c1c' }}>Ca khẩn cấp</Text>
                                                                            </View>
                                                                        )}
                                                                    </View>
                                                                    <View style={[styles.cleanedSessionTimeChip, item.type === 'urgent' && { backgroundColor: '#fee2e2' }]}>
                                                                        <Text style={[styles.cleanedSessionTimeChipText, item.type === 'urgent' && { color: '#991b1b' }]}>
                                                                            Xong lúc {formatCompletedAt(item.completedAt || current.completedAt, item.time)}
                                                                        </Text>
                                                                    </View>
                                                                </View>

                                                                <View style={styles.cleanedSessionBottom}>
                                                                    <Text style={styles.cleanedSessionCustomer}>
                                                                        Khách: <Text style={{ fontWeight: '700', color: '#0f172a' }}>{item.name || 'Khách đặt sân'}</Text>
                                                                        {item.phone ? ` (${item.phone})` : ''}
                                                                        {item.reportedBy ? (
                                                                            <Text style={{ color: '#64748b' }}> • Xử lý: <Text style={{ fontWeight: '700' }}>{item.reportedBy}</Text></Text>
                                                                        ) : null}
                                                                    </Text>
                                                                </View>
                                                                {item.reason && item.reason !== 'Đã hoàn tất dọn dẹp' && (
                                                                    <Text style={{ fontSize: 10, color: item.type === 'urgent' ? '#b91c1c' : '#64748b', marginTop: 2 }}>
                                                                        Tình trạng: <Text style={{ fontWeight: '600' }}>{item.reason}</Text>
                                                                    </Text>
                                                                )}
                                                            </View>
                                                        ))}
                                                    </View>
                                                ) : (
                                                    <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                                        <Ionicons name="time-outline" size={14} color="#94a3b8" />
                                                        <Text style={{ fontSize: 11, color: '#94a3b8' }}>
                                                            Chưa có ca nào dọn trong ngày
                                                        </Text>
                                                    </View>
                                                )}
                                            </View>
                                        </View>

                                        {/* 3. Checklist quy chuẩn vệ sinh sân cỏ (Quy chuẩn mặc định) */}
                                        <View style={styles.checklistSection}>
                                            <Text style={styles.checklistSectionTitle}>Checklist tiêu chuẩn vệ sinh sân cỏ (Quy chuẩn mặc định):</Text>
                                            {[
                                                { title: '1. Quét & gom rác, chai nước', desc: 'Dọn sạch vỏ chai, ly nhựa tại ghế chờ và đường biên' },
                                                { title: '2. Thu gom bóng & áo bib', desc: 'Kiểm tra thu hồi đủ bóng thuê và treo gọn áo tập' },
                                                { title: '3. Rà soát dị vật an toàn', desc: 'Rà soát đinh sắt, đá sỏi trên mặt cỏ nhân tạo' },
                                                { title: '4. Kiểm tra lưới & thùng rác', desc: 'Cố định lưới khung thành, dọn sạch thùng rác cạnh sân' },
                                            ].map((item, idx) => (
                                                <View key={idx} style={styles.staticCheckRow}>
                                                    <Ionicons name="checkmark-circle" size={16} color="#006b2c" />
                                                    <View style={{ flex: 1, marginLeft: 8 }}>
                                                        <Text style={styles.staticCheckTitle}>{item.title}</Text>
                                                        <Text style={styles.staticCheckDesc}>{item.desc}</Text>
                                                    </View>
                                                </View>
                                            ))}
                                        </View>

                                        {/* 4. Lịch toàn bộ các ca hôm nay của sân này (chuẩn theo bản Web) */}
                                        {sched.todayBookings && sched.todayBookings.length > 0 && (
                                            <View style={styles.detailTimelineSection}>
                                                <View style={styles.detailSectionTitleRow}>
                                                    <Ionicons name="calendar" size={13} color="#059669" />
                                                    <Text style={styles.detailSectionTitle}>
                                                        Lịch thi đấu hôm nay ({sched.todayBookings.length} ca)
                                                    </Text>
                                                </View>
                                                <View style={styles.detailTimelineTable}>
                                                    {sched.todayBookings.map((b, idx) => {
                                                        const bTime = b.time || `${b.start_time || ''} - ${b.end_time || ''}`;
                                                        const isPast = b.isEnded;
                                                        const isNext = sched.nextBooking?.time === bTime;

                                                        return (
                                                            <View
                                                                key={b.id || idx}
                                                                style={[
                                                                    styles.timelineRow,
                                                                    isNext && styles.timelineRowNext,
                                                                    isPast && styles.timelineRowPast,
                                                                ]}
                                                            >
                                                                <View style={styles.timelineTimeCol}>
                                                                    <Ionicons name="time-outline" size={13} color="#059669" />
                                                                    <Text style={styles.timelineTimeText}>{bTime}</Text>
                                                                </View>
                                                                <View style={styles.timelineGuestCol}>
                                                                    <Text style={styles.timelineGuestName}>{b.name || b.customer_name || 'Khách đặt sân'}</Text>
                                                                    {b.phone ? <Text style={styles.timelineGuestPhone}>({b.phone})</Text> : null}
                                                                </View>
                                                                <View style={styles.timelineStatusCol}>
                                                                    {isNext ? (
                                                                        <View style={styles.badgeNext}>
                                                                            <Ionicons name="alarm-outline" size={10} color="#0369a1" />
                                                                            <Text style={styles.badgeNextText}>
                                                                                Ca tiếp theo {b.isCleaned ? '(Đã dọn)' : '(Chờ dọn)'}
                                                                            </Text>
                                                                        </View>
                                                                    ) : isPast ? (
                                                                        <View style={styles.badgeFinished}>
                                                                            <Text style={styles.badgeFinishedText}>Đã kết thúc</Text>
                                                                        </View>
                                                                    ) : b.isCleaned ? (
                                                                        <View style={styles.badgeReady}>
                                                                            <Text style={styles.badgeReadyText}>Đã dọn sạch</Text>
                                                                        </View>
                                                                    ) : (
                                                                        <View style={styles.badgeWait}>
                                                                            <Text style={styles.badgeWaitText}>Chờ đá</Text>
                                                                        </View>
                                                                    )}
                                                                </View>
                                                            </View>
                                                        );
                                                    })}
                                                </View>
                                            </View>
                                        )}
                                    </ScrollView>

                                    {/* Modal Footer */}
                                    <View style={styles.modalFooterDetail}>
                                        <View style={{ flexDirection: 'row', gap: 6 }}>
                                            {/* Nút Báo đồ quên: CHỈ hiển thị khi đã dọn xong ít nhất 1 ca và không chờ dọn */}
                                            {showDetailLostButton && (
                                                <TouchableOpacity
                                                    style={[styles.smallModalBtn, { borderColor: '#bae6fd' }]}
                                                    onPress={() => {
                                                        setShowDetailModal(false);
                                                        openLostModal(detailField);
                                                    }}
                                                >
                                                    <Ionicons name="briefcase-outline" size={13} color="#0284c7" />
                                                    <Text style={[styles.smallModalBtnText, { color: '#0284c7' }]}>Báo đồ quên</Text>
                                                </TouchableOpacity>
                                            )}

                                            <TouchableOpacity
                                                style={[styles.smallModalBtn, { borderColor: '#fde68a' }]}
                                                onPress={() => {
                                                    setShowDetailModal(false);
                                                    openReportModal(detailField);
                                                }}
                                            >
                                                <Ionicons name="construct-outline" size={13} color="#b45309" />
                                                <Text style={[styles.smallModalBtnText, { color: '#b45309' }]}>Báo hỏng</Text>
                                            </TouchableOpacity>
                                        </View>

                                        <View style={{ flexDirection: 'row', gap: 6 }}>
                                            <TouchableOpacity
                                                style={styles.modalCloseBtnAction}
                                                onPress={() => setShowDetailModal(false)}
                                            >
                                                <Text style={styles.modalCloseBtnActionText}>Đóng</Text>
                                            </TouchableOpacity>

                                            {showDetailDoneButton && (
                                                <TouchableOpacity
                                                    style={styles.modalFinishBtn}
                                                    onPress={() => {
                                                        handleUpdateStatus(detailField.id, detailField.field_name, 'clean');
                                                        setShowDetailModal(false);
                                                    }}
                                                >
                                                    <Ionicons name="checkmark" size={15} color="#ffffff" />
                                                    <Text style={styles.modalFinishBtnText}>Đã xong</Text>
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    </View>
                                </>
                            );
                        })()}
                    </View>
                </View>
            </Modal>

            {/* MODAL 2: BÁO HỎNG THIẾT BỊ CHO KỸ THUẬT */}
            <Modal
                visible={showReportModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowReportModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCardWrapper}>
                        <View style={styles.modalHeader}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.modalMainHeader}>Báo hỏng thiết bị cho Kỹ thuật</Text>
                                <Text style={styles.modalSubHeader}>Phát hiện sự cố trong quá trình dọn dẹp sân bóng</Text>
                            </View>
                            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowReportModal(false)}>
                                <Ionicons name="close" size={20} color="#111827" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
                            <Text style={styles.formLabel}>Sân bóng phát hiện sự cố</Text>
                            <TextInput
                                style={[styles.modalInput, { backgroundColor: '#f1f5f9', fontWeight: '700' }]}
                                value={reportingField?.field_name || ''}
                                editable={false}
                            />

                            <Text style={styles.formLabel}>Hạng mục hư hỏng phát hiện khi dọn dẹp *</Text>
                            <View style={styles.categoryWrap}>
                                {[
                                    'Lưới khung thành & Cột',
                                    'Đèn chiếu sáng cao áp',
                                    'Mặt cỏ nhân tạo',
                                    'Hệ thống thoát nước',
                                    'Khác (Ghế chờ, cửa ra vào)',
                                ].map((cat) => {
                                    const isSel = issueData.category === cat;
                                    return (
                                        <TouchableOpacity
                                            key={cat}
                                            style={[styles.catPill, isSel && styles.catPillActive]}
                                            onPress={() => setIssueData((prev) => ({ ...prev, category: cat }))}
                                        >
                                            <Text style={[styles.catPillText, isSel && styles.catPillTextActive]}>{cat}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            <Text style={styles.formLabel}>Mức độ khẩn cấp *</Text>
                            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                                {['Khẩn cấp', 'Bình thường'].map((pri) => {
                                    const isSel = issueData.priority === pri;
                                    return (
                                        <TouchableOpacity
                                            key={pri}
                                            style={[styles.priPill, isSel && (pri === 'Khẩn cấp' ? styles.priUrgentActive : styles.priNormalActive)]}
                                            onPress={() => setIssueData((prev) => ({ ...prev, priority: pri }))}
                                        >
                                            <Text style={[styles.priPillText, isSel && { color: '#ffffff', fontWeight: '700' }]}>{pri}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            <Text style={styles.formLabel}>Mô tả chi tiết vị trí hỏng *</Text>
                            <TextInput
                                style={[styles.modalInput, { height: 75 }]}
                                placeholder="Ví dụ: Khung thành bên phải bị rách góc dưới, bóng dễ lọt ra ngoài..."
                                value={issueData.description}
                                onChangeText={(val) => setIssueData((prev) => ({ ...prev, description: val }))}
                                multiline
                            />
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowReportModal(false)}>
                                <Text style={styles.modalCancelText}>Hủy</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.modalSubmitBtn, { backgroundColor: '#d97706' }]} onPress={handleSubmitReport}>
                                <Ionicons name="send" size={15} color="#ffffff" />
                                <Text style={styles.modalSubmitText}>Gửi cho Kỹ thuật</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* MODAL 3: GHI NHẬN ĐỒ KHÁCH BỎ QUÊN MỚI */}
            <Modal
                visible={showLostModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowLostModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCardWrapper}>
                        <View style={styles.modalHeader}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.modalMainHeader}>Ghi nhận đồ khách bỏ quên</Text>
                                <Text style={styles.modalSubHeader}>Nhân viên dọn dẹp ghi nhận để chuyển Lễ tân liên hệ khách</Text>
                            </View>
                            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowLostModal(false)}>
                                <Ionicons name="close" size={20} color="#111827" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
                            <Text style={styles.formLabel}>Sân bóng phát hiện</Text>
                            <TextInput
                                style={[styles.modalInput, { backgroundColor: '#f1f5f9', fontWeight: '700' }]}
                                value={reportingLostField?.field_name || (fields[0]?.field_name || 'Sân bóng')}
                                editable={false}
                            />

                            <Text style={styles.formLabel}>Loại đồ đạc nhặt được *</Text>
                            <View style={styles.categoryWrap}>
                                {[
                                    'Áo khoác / Trang phục thi đấu',
                                    'Ví tiền / Giấy tờ tùy thân',
                                    'Chìa khóa (xe, nhà)',
                                    'Bình giữ nhiệt / Chai nước cá nhân',
                                    'Giày / Tất / Bọc ống đồng',
                                    'Điện thoại / Thiết bị điện tử',
                                    'Khác',
                                ].map((type) => {
                                    const isSel = lostData.itemType === type;
                                    return (
                                        <TouchableOpacity
                                            key={type}
                                            style={[styles.catPill, isSel && styles.catPillActive]}
                                            onPress={() => setLostData((prev) => ({ ...prev, itemType: type }))}
                                        >
                                            <Text style={[styles.catPillText, isSel && styles.catPillTextActive]}>{type}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            <Text style={styles.formLabel}>Vị trí phát hiện *</Text>
                            <View style={styles.categoryWrap}>
                                {[
                                    'Băng ghế chờ khán đài',
                                    'Khu vực khung thành',
                                    'Giữa sân / Góc sân',
                                    'Khu vực thay đồ / Nhà vệ sinh',
                                    'Bãi đỗ xe',
                                ].map((loc) => {
                                    const isSel = lostData.location === loc;
                                    return (
                                        <TouchableOpacity
                                            key={loc}
                                            style={[styles.catPill, isSel && styles.catPillActive]}
                                            onPress={() => setLostData((prev) => ({ ...prev, location: loc }))}
                                        >
                                            <Text style={[styles.catPillText, isSel && styles.catPillTextActive]}>{loc}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                            <TextInput
                                style={[styles.modalInput, { marginTop: 4 }]}
                                placeholder="Hoặc ghi rõ vị trí cụ thể..."
                                value={lostData.location}
                                onChangeText={(val) => setLostData((prev) => ({ ...prev, location: val }))}
                            />

                            <Text style={styles.formLabel}>Ngày phát hiện</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="YYYY-MM-DD (Ví dụ: 2026-11-16)"
                                value={lostData.bookingDate}
                                onChangeText={(val) => setLostData((prev) => ({ ...prev, bookingDate: val }))}
                            />

                            <Text style={styles.formLabel}>Mô tả chi tiết nhận dạng <Text style={{ color: '#ef4444' }}>*</Text></Text>
                            <TextInput
                                style={[styles.modalInput, { height: 60 }]}
                                placeholder="Ví dụ: Áo khoác nỉ Nike màu xám đen, có chìa khóa xe trong túi áo..."
                                value={lostData.description}
                                onChangeText={(val) => setLostData((prev) => ({ ...prev, description: val }))}
                                multiline
                            />

                            <Text style={styles.formLabel}>Thông tin ca đá / Khách nghi vấn</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="Ví dụ: Khách vừa đá ca 19:00 - 20:00..."
                                value={lostData.guestInfo}
                                onChangeText={(val) => setLostData((prev) => ({ ...prev, guestInfo: val }))}
                            />

                            <Text style={styles.formLabel}>Số điện thoại khách (nếu biết)</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="Ví dụ: 0912 345 678..."
                                keyboardType="phone-pad"
                                value={lostData.customerPhone}
                                onChangeText={(val) => setLostData((prev) => ({ ...prev, customerPhone: val }))}
                            />
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowLostModal(false)}>
                                <Text style={styles.modalCancelText}>Hủy</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.modalSubmitBtn, { backgroundColor: '#0284c7' }]} onPress={handleSubmitLostItem}>
                                <Ionicons name="save" size={15} color="#ffffff" />
                                <Text style={styles.modalSubmitText}>Lưu & Báo cho Lễ tân</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* MODAL 4: CHỈNH SỬA THÔNG TIN ĐỒ KHÁCH QUÊN */}
            <Modal
                visible={showEditLostModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowEditLostModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCardWrapper}>
                        <View style={styles.modalHeader}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.modalMainHeader}>Chỉnh sửa đồ khách quên</Text>
                                <Text style={styles.modalSubHeader}>Cập nhật trạng thái xử lý và thông tin bàn giao đồ</Text>
                            </View>
                            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowEditLostModal(false)}>
                                <Ionicons name="close" size={20} color="#111827" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
                            <Text style={styles.formLabel}>Trạng thái đồ thất lạc *</Text>
                            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
                                {[
                                    { key: 'pending', label: '⏳ Chờ trả khách' },
                                    { key: 'returned', label: '✅ Đã bàn giao' },
                                ].map((st) => {
                                    const isSel = (editingLostItem?.status || 'pending') === st.key;
                                    return (
                                        <TouchableOpacity
                                            key={st.key}
                                            style={[styles.priPill, isSel && (st.key === 'returned' ? styles.priNormalActive : styles.priUrgentActive)]}
                                            onPress={() => setEditingLostItem((prev) => ({ ...prev, status: st.key }))}
                                        >
                                            <Text style={[styles.priPillText, isSel && { color: '#ffffff', fontWeight: '700' }]}>{st.label}</Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>

                            <Text style={styles.formLabel}>Loại đồ đạc *</Text>
                            <TextInput
                                style={styles.modalInput}
                                value={editingLostItem?.item_type || editingLostItem?.itemType || ''}
                                onChangeText={(val) => setEditingLostItem((prev) => ({ ...prev, item_type: val, itemType: val }))}
                            />

                            <Text style={styles.formLabel}>Vị trí phát hiện</Text>
                            <TextInput
                                style={styles.modalInput}
                                value={editingLostItem?.location || ''}
                                onChangeText={(val) => setEditingLostItem((prev) => ({ ...prev, location: val }))}
                            />

                            <Text style={styles.formLabel}>Mô tả chi tiết đồ vật</Text>
                            <TextInput
                                style={[styles.modalInput, { height: 60 }]}
                                value={editingLostItem?.description || ''}
                                onChangeText={(val) => setEditingLostItem((prev) => ({ ...prev, description: val }))}
                                multiline
                            />

                            <Text style={styles.formLabel}>Thông tin người nhận / Ghi chú bàn giao</Text>
                            <TextInput
                                style={styles.modalInput}
                                placeholder="Ví dụ: Đã bàn giao lại cho khách lúc 18h30..."
                                value={editingLostItem?.return_note || editingLostItem?.returnNote || ''}
                                onChangeText={(val) => setEditingLostItem((prev) => ({ ...prev, return_note: val, returnNote: val }))}
                            />
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowEditLostModal(false)}>
                                <Text style={styles.modalCancelText}>Hủy bỏ</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.modalSubmitBtn, { backgroundColor: '#006b2c' }]} onPress={handleSaveEditLostItem}>
                                <Ionicons name="checkmark" size={15} color="#ffffff" />
                                <Text style={styles.modalSubmitText}>Lưu thay đổi</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
            {/* MODAL 5: CHỌN SÂN BÓNG CHO BỘ LỌC THỐNG KÊ */}
            <Modal
                visible={showFieldSelectModal}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowFieldSelectModal(false)}
            >
                <TouchableOpacity
                    style={styles.fieldModalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowFieldSelectModal(false)}
                >
                    <View style={styles.fieldModalContent} onStartShouldSetResponder={() => true}>
                        <View style={styles.fieldModalHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <View style={styles.fieldModalIconBox}>
                                    <Ionicons name="football" size={18} color="#006b2c" />
                                </View>
                                <View>
                                    <Text style={styles.fieldModalTitle}>Chọn sân bóng</Text>
                                    <Text style={styles.fieldModalSub}>Lọc dữ liệu thống kê theo sân</Text>
                                </View>
                            </View>
                            <TouchableOpacity
                                style={styles.fieldModalCloseBtn}
                                onPress={() => setShowFieldSelectModal(false)}
                            >
                                <Ionicons name="close" size={20} color="#64748b" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
                            {/* Option: Tất cả sân bóng */}
                            <TouchableOpacity
                                style={[
                                    styles.fieldOptionItem,
                                    statsFieldFilter === 'all' && styles.fieldOptionItemActive
                                ]}
                                onPress={() => {
                                    setStatsFieldFilter('all');
                                    setShowFieldSelectModal(false);
                                }}
                                activeOpacity={0.7}
                            >
                                <View style={styles.fieldOptionLeft}>
                                    <View style={[
                                        styles.fieldOptionIconWrap,
                                        statsFieldFilter === 'all' && styles.fieldOptionIconWrapActive
                                    ]}>
                                        <Ionicons
                                            name="apps-outline"
                                            size={18}
                                            color={statsFieldFilter === 'all' ? '#006b2c' : '#64748b'}
                                        />
                                    </View>
                                    <View>
                                        <Text style={[
                                            styles.fieldOptionName,
                                            statsFieldFilter === 'all' && styles.fieldOptionNameActive
                                        ]}>
                                            Tất cả sân bóng
                                        </Text>
                                        <Text style={styles.fieldOptionDesc}>
                                            Toàn bộ {fields.length} sân trong hệ thống
                                        </Text>
                                    </View>
                                </View>
                                {statsFieldFilter === 'all' && (
                                    <Ionicons name="checkmark-circle" size={20} color="#006b2c" />
                                )}
                            </TouchableOpacity>

                            {/* Option: Từng sân bóng cụ thể */}
                            {fields.map((f) => {
                                const isSelected = statsFieldFilter === f.field_name || statsFieldFilter === String(f.id);
                                return (
                                    <TouchableOpacity
                                        key={f.id}
                                        style={[
                                            styles.fieldOptionItem,
                                            isSelected && styles.fieldOptionItemActive
                                        ]}
                                        onPress={() => {
                                            setStatsFieldFilter(f.field_name);
                                            setShowFieldSelectModal(false);
                                        }}
                                        activeOpacity={0.7}
                                    >
                                        <View style={styles.fieldOptionLeft}>
                                            <View style={[
                                                styles.fieldOptionIconWrap,
                                                isSelected && styles.fieldOptionIconWrapActive
                                            ]}>
                                                <Ionicons
                                                    name="football-outline"
                                                    size={18}
                                                    color={isSelected ? '#006b2c' : '#64748b'}
                                                />
                                            </View>
                                            <View>
                                                <Text style={[
                                                    styles.fieldOptionName,
                                                    isSelected && styles.fieldOptionNameActive
                                                ]}>
                                                    {f.field_name}
                                                </Text>
                                                <Text style={styles.fieldOptionDesc}>
                                                    {f.field_type || 'Sân cỏ nhân tạo'}
                                                </Text>
                                            </View>
                                        </View>
                                        {isSelected && (
                                            <Ionicons name="checkmark-circle" size={20} color="#006b2c" />
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    </View>
                </TouchableOpacity>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#f8fafc',
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#ffffff',
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
    },
    topBarLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    iconCircleBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#f1f5f9',
        justifyContent: 'center',
        alignItems: 'center',
    },
    dashboardEyebrow: {
        fontSize: 9,
        fontWeight: '700',
        color: '#64748b',
        letterSpacing: 0.5,
    },
    topBarTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: '#0f172a',
        marginTop: 2,
    },
    refreshBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#f0fdf4',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#bbf7d0',
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 100,
    },
    statsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginBottom: 14,
    },
    statCard: {
        width: '48.5%',
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
        elevation: 1,
    },
    statCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    statIcon: {
        width: 26,
        height: 26,
        borderRadius: 6,
        justifyContent: 'center',
        alignItems: 'center',
    },
    statBadgeGreen: {
        backgroundColor: '#dcfce7',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    statBadgeGreenText: {
        fontSize: 9,
        fontWeight: '700',
        color: '#15803d',
    },
    statBadgeRed: {
        backgroundColor: '#fee2e2',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    statBadgeRedText: {
        fontSize: 9,
        fontWeight: '700',
        color: '#b91c1c',
    },
    statLabel: {
        fontSize: 11,
        color: '#64748b',
        fontWeight: '600',
    },
    statValue: {
        fontSize: 17,
        fontWeight: '900',
        color: '#0f172a',
        marginTop: 2,
    },
    statUnit: {
        fontSize: 11,
        fontWeight: '600',
        color: '#64748b',
    },
    tabsWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginBottom: 12,
    },
    tabsBar: {
        marginBottom: 12,
    },
    tabBtn: {
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 20,
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    tabBtnActive: {
        backgroundColor: '#006b2c',
        borderColor: '#006b2c',
    },
    tabBtnText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#475569',
    },
    tabBtnTextActive: {
        color: '#ffffff',
        fontWeight: '700',
    },
    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginBottom: 12,
        gap: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 13,
        color: '#0f172a',
        padding: 0,
    },
    centerBox: {
        padding: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pitchList: {
        gap: 12,
    },
    pitchCard: {
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 3,
        elevation: 1,
    },
    pitchHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    soccerIconBox: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: '#ecfdf5',
        borderWidth: 1,
        borderColor: '#a7f3d0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    pitchName: {
        fontSize: 14,
        fontWeight: '800',
        color: '#0f172a',
    },
    pitchType: {
        fontSize: 11,
        color: '#64748b',
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 12,
    },
    badgeClean: {
        backgroundColor: '#dcfce7',
    },
    badgeProgress: {
        backgroundColor: '#fef3c7',
    },
    badgeUrgent: {
        backgroundColor: '#fee2e2',
    },
    statusBadgeText: {
        fontSize: 11,
        fontWeight: '700',
    },
    textClean: {
        color: '#15803d',
    },
    textProgress: {
        color: '#b45309',
    },
    textUrgent: {
        color: '#b91c1c',
    },
    countdownBanner: {
        backgroundColor: '#f0f9ff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#bae6fd',
        padding: 10,
        marginBottom: 10,
    },
    countdownHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    countdownLabel: {
        fontSize: 11,
        color: '#0369a1',
        fontWeight: '600',
    },
    countdownSlot: {
        fontSize: 12,
        fontWeight: '800',
        color: '#0c4a6e',
    },
    countdownChip: {
        backgroundColor: '#e0f2fe',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
    },
    countdownChipText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#0284c7',
    },
    countdownSub: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    countdownSubText: {
        fontSize: 11,
        color: '#475569',
    },
    phoneLink: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    phoneLinkText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#0284c7',
    },
    readyBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f0fdf4',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#bbf7d0',
        padding: 8,
        gap: 6,
        marginBottom: 10,
    },
    readyBannerText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#15803d',
    },
    pitchToolbar: {
        flexDirection: 'row',
        gap: 6,
        alignItems: 'center',
        width: '100%',
    },
    toolbarBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
        paddingVertical: 7,
        borderRadius: 6,
        gap: 3,
    },
    btnDetail: {
        backgroundColor: '#f1f5f9',
        borderWidth: 1,
        borderColor: '#cbd5e1',
    },
    btnDetailText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#0f172a',
    },
    btnDone: {
        backgroundColor: '#006b2c',
    },
    btnDoneText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#ffffff',
    },
    btnLost: {
        backgroundColor: '#f0f9ff',
        borderWidth: 1,
        borderColor: '#bae6fd',
    },
    btnLostText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#0284c7',
    },
    btnReport: {
        backgroundColor: '#fef3c7',
        borderWidth: 1,
        borderColor: '#fde68a',
    },
    btnReportText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#b45309',
    },
    logsCard: {
        marginTop: 14,
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    logsHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
        paddingBottom: 8,
        marginBottom: 8,
    },
    logsTitle: {
        fontSize: 13,
        fontWeight: '800',
        color: '#0f172a',
    },
    logsSubtitle: {
        fontSize: 10,
        color: '#64748b',
    },
    logRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        borderBottomWidth: 1,
        borderBottomColor: '#f8fafc',
    },
    logTime: {
        fontSize: 11,
        fontWeight: '700',
        color: '#64748b',
    },
    logFieldName: {
        fontSize: 12,
        fontWeight: '700',
        color: '#0f172a',
    },
    logStatusText: {
        fontSize: 10,
        color: '#15803d',
    },
    logCleaner: {
        fontSize: 10,
        color: '#64748b',
    },
    emptyLogsBox: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 20,
        gap: 6,
    },
    emptyLogsText: {
        fontSize: 12,
        color: '#94a3b8',
        fontWeight: '500',
    },
    /* ── LOST & FOUND PANEL STYLES (ĐỒ KHÁCH BỎ QUÊN) ── */
    lostContainer: {
        gap: 12,
    },
    lostPanelHeader: {
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    lostPanelTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: '#0f172a',
    },
    lostPanelSub: {
        fontSize: 11,
        color: '#64748b',
        marginTop: 3,
        lineHeight: 16,
    },
    addLostBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        marginTop: 10,
        backgroundColor: '#006b2c',
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 8,
        gap: 4,
    },
    addLostBtnText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#ffffff',
    },
    lostSearchFilterBox: {
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 10,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        gap: 8,
    },
    lostSearchInner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8fafc',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#cbd5e1',
        paddingHorizontal: 10,
        paddingVertical: 6,
        gap: 6,
    },
    lostSearchInput: {
        flex: 1,
        fontSize: 12,
        color: '#0f172a',
        padding: 0,
    },
    subTabsRow: {
        flexDirection: 'row',
        backgroundColor: '#f1f5f9',
        borderRadius: 8,
        padding: 3,
        gap: 4,
    },
    subTabItem: {
        flex: 1,
        paddingVertical: 6,
        alignItems: 'center',
        borderRadius: 6,
    },
    subTabItemActive: {
        backgroundColor: '#ffffff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 2,
        elevation: 1,
    },
    subTabText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#64748b',
    },
    subTabTextActive: {
        color: '#0f172a',
        fontWeight: '700',
    },
    emptyCardBox: {
        backgroundColor: '#ffffff',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 30,
        gap: 6,
    },
    emptyTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: '#475569',
    },
    emptySub: {
        fontSize: 11,
        color: '#94a3b8',
    },
    lostCard: {
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 3,
        elevation: 1,
    },
    lostHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 6,
    },
    lostItemTitle: {
        fontSize: 14,
        fontWeight: '800',
        color: '#0f172a',
    },
    lostSubtitle: {
        fontSize: 11,
        color: '#64748b',
        marginTop: 2,
    },
    lostBadge: {
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 6,
    },
    lostBadgePending: {
        backgroundColor: '#fee2e2',
    },
    lostBadgeDone: {
        backgroundColor: '#dcfce7',
    },
    lostBadgeText: {
        fontSize: 10,
        fontWeight: '800',
    },
    lostDesc: {
        fontSize: 12,
        color: '#334155',
        lineHeight: 17,
        marginBottom: 6,
    },
    returnNoteBox: {
        backgroundColor: '#f0fdf4',
        padding: 6,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#bbf7d0',
        marginBottom: 6,
    },
    returnNoteText: {
        fontSize: 11,
        color: '#15803d',
        fontWeight: '500',
    },
    lostMetaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderColor: '#f1f5f9',
        paddingTop: 6,
        marginBottom: 8,
    },
    lostMetaText: {
        fontSize: 11,
        color: '#64748b',
    },
    lostCardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    returnToggleBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
        gap: 5,
    },
    returnBtnPending: {
        backgroundColor: '#f0fdf4',
        borderWidth: 1,
        borderColor: '#86efac',
    },
    returnBtnDone: {
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    returnToggleText: {
        fontSize: 11,
        fontWeight: '700',
    },
    lostIconBtn: {
        width: 30,
        height: 30,
        borderRadius: 6,
        backgroundColor: '#f1f5f9',
        justifyContent: 'center',
        alignItems: 'center',
    },
    /* ── STATS PANEL STYLES ── */
    statsContainer: {
        gap: 10,
    },
    statsCardBox: {
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    statsCardTitle: {
        fontSize: 11,
        fontWeight: '800',
        color: '#64748b',
        letterSpacing: 0.5,
        marginBottom: 10,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
    },
    statsRowLabel: {
        fontSize: 12,
        color: '#334155',
    },
    statsRowVal: {
        fontSize: 13,
        fontWeight: '700',
        color: '#0f172a',
    },
    /* ── MODALS STYLES ── */
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },
    modalCardWrapper: {
        width: '100%',
        maxWidth: 480,
        backgroundColor: '#ffffff',
        borderRadius: 14,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 6,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
        paddingBottom: 8,
        marginBottom: 10,
    },
    modalMainHeader: {
        fontSize: 16,
        fontWeight: '800',
        color: '#0f172a',
    },
    modalSubHeader: {
        fontSize: 11,
        color: '#64748b',
        marginTop: 2,
    },
    modalCloseBtn: {
        padding: 4,
    },
    detailDateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#f8fafc',
        padding: 8,
        borderRadius: 8,
        marginBottom: 10,
    },
    detailDateText: {
        fontSize: 12,
        color: '#64748b',
    },
    detailGridRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
    },
    detailMatchCard: {
        flex: 1,
        backgroundColor: '#f8fafc',
        borderRadius: 8,
        padding: 10,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    detailCardHead: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
        paddingBottom: 4,
    },
    detailCardHeadText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#334155',
    },
    detailMatchSlot: {
        fontSize: 13,
        fontWeight: '800',
        color: '#0f172a',
    },
    detailMatchGuest: {
        fontSize: 11,
        color: '#475569',
        marginTop: 2,
    },
    detailMatchPhone: {
        fontSize: 10,
        color: '#0284c7',
        marginTop: 1,
    },
    detailCountdownPill: {
        marginTop: 6,
        backgroundColor: '#e0f2fe',
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: 6,
    },
    detailCountdownPillText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#0369a1',
    },
    cleanedItemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 3,
    },
    cleanedItemText: {
        fontSize: 11,
        color: '#334155',
    },
    cleanedSessionCard: {
        backgroundColor: '#f0fdf4',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#bbf7d0',
        padding: 8,
        marginBottom: 6,
    },
    cleanedSessionTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    cleanedSessionTitle: {
        fontSize: 11,
        fontWeight: '700',
        color: '#15803d',
    },
    cleanedSessionTimeChip: {
        backgroundColor: '#dcfce7',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: '#86efac',
    },
    cleanedSessionTimeChipText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#166534',
    },
    cleanedSessionBottom: {
        marginTop: 2,
    },
    cleanedSessionCustomer: {
        fontSize: 11,
        color: '#334155',
    },
    checklistSection: {
        backgroundColor: '#f8fafc',
        borderRadius: 8,
        padding: 10,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginBottom: 10,
    },
    checklistSectionTitle: {
        fontSize: 11,
        fontWeight: '700',
        color: '#334155',
        marginBottom: 6,
    },
    staticCheckRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingVertical: 4,
    },
    staticCheckTitle: {
        fontSize: 11,
        fontWeight: '700',
        color: '#0f172a',
    },
    staticCheckDesc: {
        fontSize: 10,
        color: '#64748b',
    },
    /* ── Lịch thi đấu hôm nay trong modal chi tiết (Section 4) ── */
    detailTimelineSection: {
        backgroundColor: '#f8fafc',
        borderRadius: 8,
        padding: 10,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginBottom: 10,
    },
    detailSectionTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
    },
    detailSectionTitle: {
        fontSize: 11,
        fontWeight: '700',
        color: '#0f172a',
    },
    detailTimelineTable: {
        gap: 6,
    },
    timelineRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#ffffff',
        padding: 6,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#f1f5f9',
    },
    timelineRowNext: {
        borderColor: '#bae6fd',
        backgroundColor: '#f0f9ff',
    },
    timelineRowPast: {
        opacity: 0.6,
    },
    timelineTimeCol: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    timelineTimeText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#0f172a',
    },
    timelineGuestCol: {
        flex: 1,
        marginLeft: 8,
    },
    timelineGuestName: {
        fontSize: 11,
        fontWeight: '600',
        color: '#334155',
    },
    timelineGuestPhone: {
        fontSize: 10,
        color: '#64748b',
    },
    timelineStatusCol: {
        alignItems: 'flex-end',
    },
    badgeNext: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: '#e0f2fe',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
    },
    badgeNextText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#0369a1',
    },
    badgeFinished: {
        backgroundColor: '#f1f5f9',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
    },
    badgeFinishedText: {
        fontSize: 10,
        color: '#64748b',
    },
    badgeReady: {
        backgroundColor: '#dcfce7',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
    },
    badgeReadyText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#15803d',
    },
    badgeWait: {
        backgroundColor: '#fef3c7',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
    },
    badgeWaitText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#b45309',
    },
    modalFooterDetail: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#f1f5f9',
        paddingTop: 10,
        marginTop: 6,
    },
    smallModalBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 6,
        borderWidth: 1,
        gap: 3,
    },
    smallModalBtnText: {
        fontSize: 11,
        fontWeight: '700',
    },
    modalCloseBtnAction: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: '#f1f5f9',
    },
    modalCloseBtnActionText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#475569',
    },
    modalFinishBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: '#006b2c',
        gap: 4,
    },
    modalFinishBtnText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#ffffff',
    },
    formLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: '#334155',
        marginBottom: 6,
    },
    modalInput: {
        borderWidth: 1,
        borderColor: '#cbd5e1',
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        fontSize: 13,
        color: '#0f172a',
        backgroundColor: '#ffffff',
        marginBottom: 10,
    },
    categoryWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginBottom: 10,
    },
    catPill: {
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 6,
        backgroundColor: '#f1f5f9',
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    catPillActive: {
        backgroundColor: '#006b2c',
        borderColor: '#006b2c',
    },
    catPillText: {
        fontSize: 11,
        color: '#475569',
        fontWeight: '500',
    },
    catPillTextActive: {
        color: '#ffffff',
        fontWeight: '700',
    },
    priPill: {
        flex: 1,
        paddingVertical: 7,
        alignItems: 'center',
        borderRadius: 6,
        backgroundColor: '#f1f5f9',
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    priUrgentActive: {
        backgroundColor: '#b91c1c',
        borderColor: '#b91c1c',
    },
    priNormalActive: {
        backgroundColor: '#006b2c',
        borderColor: '#006b2c',
    },
    priPillText: {
        fontSize: 12,
        color: '#475569',
        fontWeight: '600',
    },
    modalFooter: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 8,
        marginTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#f1f5f9',
        paddingTop: 10,
    },
    modalCancelBtn: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#cbd5e1',
    },
    modalCancelText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#475569',
    },
    modalSubmitBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 6,
        gap: 5,
    },
    modalSubmitText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#ffffff',
    },
    /* ── STYLES BỔ SUNG CHO SEGMENTED TAB VÀ THỐNG KÊ CA VỆ SINH ── */
    proPill: {
        backgroundColor: '#fef3c7',
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: '#fde68a',
    },
    proPillText: {
        fontSize: 9,
        fontWeight: '800',
        color: '#b45309',
    },
    topBarRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#ffffff',
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
        paddingHorizontal: 16,
        gap: 8,
    },
    tabButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
        gap: 6,
    },
    tabButtonActive: {
        borderBottomColor: '#006b2c',
    },
    tabButtonText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#64748b',
    },
    tabButtonTextActive: {
        color: '#006b2c',
        fontWeight: '700',
    },
    tabBadge: {
        backgroundColor: '#dc2626',
        borderRadius: 10,
        paddingHorizontal: 6,
        paddingVertical: 1,
    },
    tabBadgeText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#ffffff',
    },
    statsControlCard: {
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginBottom: 12,
    },
    statsBadgeTag: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        backgroundColor: '#dcfce7',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
        gap: 4,
        marginBottom: 6,
    },
    statsBadgeTagText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#15803d',
        letterSpacing: 0.5,
    },
    statsControlTitle: {
        fontSize: 15,
        fontWeight: '800',
        color: '#0f172a',
    },
    statsControlDesc: {
        fontSize: 12,
        color: '#64748b',
        lineHeight: 17,
        marginTop: 4,
    },
    filterGroup: {
        marginBottom: 12,
    },
    filterGroupLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: '#334155',
        marginBottom: 6,
    },
    rangePillRow: {
        flexDirection: 'row',
        backgroundColor: '#f1f5f9',
        borderRadius: 8,
        padding: 3,
        gap: 4,
    },
    rangePill: {
        flex: 1,
        paddingVertical: 7,
        alignItems: 'center',
        borderRadius: 6,
    },
    rangePillActive: {
        backgroundColor: '#006b2c',
    },
    rangePillText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748b',
    },
    rangePillTextActive: {
        color: '#ffffff',
        fontWeight: '700',
    },
    fieldPill: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 20,
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#cbd5e1',
    },
    fieldPillActive: {
        backgroundColor: '#006b2c',
        borderColor: '#006b2c',
    },
    fieldPillText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#475569',
    },
    fieldPillTextActive: {
        color: '#ffffff',
        fontWeight: '700',
    },
    statsKpiGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginBottom: 14,
    },
    statsKpiCard: {
        width: '48.5%',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
    },
    statsKpiTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    statsKpiIconBox: {
        width: 26,
        height: 26,
        borderRadius: 6,
        justifyContent: 'center',
        alignItems: 'center',
    },
    statsKpiTagChip: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    statsKpiTagChipText: {
        fontSize: 9,
        fontWeight: '700',
    },
    statsKpiValue: {
        fontSize: 20,
        fontWeight: '900',
        marginBottom: 2,
    },
    statsKpiLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: '#334155',
    },
    statsKpiSub: {
        fontSize: 10,
        color: '#64748b',
        marginTop: 2,
    },
    shareReportBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#006b2c',
        borderRadius: 10,
        paddingVertical: 11,
        gap: 6,
        marginBottom: 16,
    },
    shareReportBtnText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#ffffff',
    },
    statsSectionCard: {
        backgroundColor: '#ffffff',
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginBottom: 14,
    },
    statsSectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
        paddingBottom: 10,
        marginBottom: 12,
    },
    statsSectionTitle: {
        fontSize: 13,
        fontWeight: '800',
        color: '#0f172a',
    },
    statsSectionSub: {
        fontSize: 11,
        color: '#64748b',
        marginTop: 2,
    },
    sectionBadgeCount: {
        backgroundColor: '#f1f5f9',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
    },
    sectionBadgeCountText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#475569',
    },
    statsPitchRow: {
        borderBottomWidth: 1,
        borderBottomColor: '#f8fafc',
        paddingVertical: 10,
        gap: 6,
    },
    statsPitchTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    statsPitchIconBox: {
        width: 28,
        height: 28,
        borderRadius: 6,
        backgroundColor: '#ecfdf5',
        borderWidth: 1,
        borderColor: '#a7f3d0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    statsPitchName: {
        fontSize: 13,
        fontWeight: '800',
        color: '#0f172a',
    },
    statsPitchType: {
        fontSize: 10,
        color: '#64748b',
    },
    statsPitchCountBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: '#f0fdf4',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: '#bbf7d0',
    },
    statsPitchCountText: {
        fontSize: 11,
        color: '#15803d',
    },
    statsPitchProgressWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    statsPitchProgressBar: {
        flex: 1,
        height: 6,
        backgroundColor: '#f1f5f9',
        borderRadius: 3,
        overflow: 'hidden',
    },
    statsPitchProgressFill: {
        height: '100%',
        backgroundColor: '#006b2c',
        borderRadius: 3,
    },
    statsPitchProgressText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#006b2c',
        width: 35,
        textAlign: 'right',
    },
    statsPitchTagsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 2,
    },
    statsPitchTag: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        borderWidth: 1,
    },
    statsPitchTagText: {
        fontSize: 10,
        fontWeight: '600',
    },
    statsPitchStatusPill: {
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 6,
        borderWidth: 1,
    },
    statsPitchStatusText: {
        fontSize: 10,
        fontWeight: '700',
    },
    statsPitchLatestText: {
        fontSize: 10,
        color: '#64748b',
        marginTop: 2,
    },
    historyCard: {
        backgroundColor: '#f8fafc',
        borderRadius: 10,
        padding: 10,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginBottom: 8,
        gap: 6,
    },
    historyHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    historyField: {
        fontSize: 13,
        fontWeight: '800',
        color: '#0f172a',
    },
    historySlotBadge: {
        backgroundColor: '#dcfce7',
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 4,
    },
    historySlotBadgeText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#15803d',
    },
    historyTimeBadge: {
        fontSize: 10,
        fontWeight: '700',
        color: '#006b2c',
    },
    historyDateBadge: {
        fontSize: 9,
        color: '#64748b',
    },
    historyDesc: {
        fontSize: 11,
        color: '#334155',
        lineHeight: 16,
    },
    historyFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#e2e8f0',
        paddingTop: 6,
        marginTop: 2,
    },
    historyCleaner: {
        fontSize: 10,
        color: '#64748b',
    },
    historyReporterTag: {
        backgroundColor: '#f1f5f9',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    historyReporterTagText: {
        fontSize: 9,
        fontWeight: '600',
        color: '#475569',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 30,
        gap: 6,
    },
    emptyText: {
        fontSize: 12,
        color: '#94a3b8',
        fontWeight: '500',
    },
    /* Field Dropdown Selector Styles */
    fieldDropdownBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginTop: 4,
    },
    fieldDropdownLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        flex: 1,
        marginRight: 8,
    },
    fieldDropdownText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#334155',
    },
    fieldDropdownTextActive: {
        color: '#006b2c',
        fontWeight: '700',
    },
    fieldDropdownRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    fieldModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    fieldModalContent: {
        width: '100%',
        maxWidth: 400,
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 8,
    },
    fieldModalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#f1f5f9',
        paddingBottom: 12,
        marginBottom: 10,
    },
    fieldModalIconBox: {
        width: 34,
        height: 34,
        borderRadius: 8,
        backgroundColor: '#ecfdf5',
        borderWidth: 1,
        borderColor: '#a7f3d0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fieldModalTitle: {
        fontSize: 15,
        fontWeight: '800',
        color: '#0f172a',
    },
    fieldModalSub: {
        fontSize: 11,
        color: '#64748b',
        marginTop: 1,
    },
    fieldModalCloseBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#f1f5f9',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fieldOptionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderRadius: 10,
        marginBottom: 6,
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#f1f5f9',
    },
    fieldOptionItemActive: {
        backgroundColor: '#f0fdf4',
        borderColor: '#86efac',
    },
    fieldOptionLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flex: 1,
    },
    fieldOptionIconWrap: {
        width: 32,
        height: 32,
        borderRadius: 8,
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fieldOptionIconWrapActive: {
        backgroundColor: '#ecfdf5',
        borderColor: '#a7f3d0',
    },
    fieldOptionName: {
        fontSize: 13,
        fontWeight: '600',
        color: '#334155',
    },
    fieldOptionNameActive: {
        fontWeight: '800',
        color: '#006b2c',
    },
    fieldOptionDesc: {
        fontSize: 10,
        color: '#64748b',
        marginTop: 1,
    },
});
