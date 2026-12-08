import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    FlatList,
    TextInput,
    TouchableOpacity,
    Switch,
    ActivityIndicator,
    Alert,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
    getSystemSettingsApi,
    updateSystemSettingsApi,
    resetSystemSettingsApi,
    getAuditLogsApi,
    cleanupAuditLogsApi,
} from '../api/systemApi';

const DEFAULT_SETTINGS = {
    general: {
        site_name: 'Sân Bóng Hải Châu',
        hotline: '1900 88 99 22',
        email: 'contact@sanbonghaichau.vn',
        address: 'Hải Châu, Đà Nẵng',
        open_time: '05:00',
        close_time: '23:00',
        announcement: '',
    },
    booking: {
        qr_hold_minutes: 10,
        deposit_percent: 50,
        cancel_before_hours: 2,
        allow_customer_cancel: true,
        auto_cleaning_after_match: true,
    },
    payment: {
        bank_code: 'MB',
        bank_account_no: '',
        bank_account_name: '',
        transfer_prefix: 'SBHC',
        enable_qr_payment: true,
        enable_cash_payment: true,
    },
    security: {
        maintenance_mode: false,
        maintenance_message: 'Hệ thống đang bảo trì định kỳ. Vui lòng quay lại sau ít phút.',
        otp_expire_minutes: 10,
        otp_cooldown_seconds: 45,
        log_retention_days: 90,
    },
};

const MODULE_LABELS = {
    auth: 'Đăng nhập',
    booking: 'Đặt sân',
    payment: 'Thanh toán',
    users: 'Người dùng',
    fields: 'Sân bóng',
    timeslots: 'Khung giờ',
    services: 'Dịch vụ',
    vouchers: 'Voucher',
    facility: 'Vệ sinh / Bảo trì',
    settings: 'Hệ thống',
};

export default function SystemSettingsScreen({ navigation, route }) {
    const [mainTab, setMainTab] = useState(route?.params?.initialTab === 'logs' ? 'logs' : 'settings');

    // Settings state
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const [loadingSettings, setLoadingSettings] = useState(true);
    const [saving, setSaving] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [refreshingSettings, setRefreshingSettings] = useState(false);

    // Logs state
    const [logs, setLogs] = useState([]);
    const [logStats, setLogStats] = useState({});
    const [loadingLogs, setLoadingLogs] = useState(true);
    const [refreshingLogs, setRefreshingLogs] = useState(false);
    const [logSearch, setLogSearch] = useState('');
    const [logStatusFilter, setLogStatusFilter] = useState('all');

    const mergeWithDefaults = (incoming = {}) => ({
        general: { ...DEFAULT_SETTINGS.general, ...(incoming.general || {}) },
        booking: { ...DEFAULT_SETTINGS.booking, ...(incoming.booking || {}) },
        payment: { ...DEFAULT_SETTINGS.payment, ...(incoming.payment || {}) },
        security: { ...DEFAULT_SETTINGS.security, ...(incoming.security || {}) },
    });

    const loadSettings = async () => {
        try {
            const data = await getSystemSettingsApi();
            setSettings(mergeWithDefaults(data?.settings || data || {}));
        } catch (e) {
            Alert.alert('Lỗi', e.response?.data?.error || 'Không thể tải cấu hình hệ thống.');
        } finally {
            setLoadingSettings(false);
            setRefreshingSettings(false);
        }
    };

    const loadLogs = async () => {
        try {
            const params = { page_size: 50 };
            if (logSearch.trim()) params.search = logSearch.trim();
            if (logStatusFilter !== 'all') params.status = logStatusFilter;
            const data = await getAuditLogsApi(params);
            setLogs(data?.logs || data?.results || (Array.isArray(data) ? data : []));
            setLogStats(data?.stats || {});
        } catch (e) {
            console.warn('Lỗi tải nhật ký:', e.message);
        } finally {
            setLoadingLogs(false);
            setRefreshingLogs(false);
        }
    };

    useEffect(() => {
        loadSettings();
    }, []);

    useEffect(() => {
        if (mainTab === 'logs') {
            loadLogs();
        }
    }, [mainTab, logStatusFilter]);

    const updateField = (group, field, value) => {
        setSettings((prev) => ({
            ...prev,
            [group]: {
                ...prev[group],
                [field]: value,
            },
        }));
    };

    const handleSave = async () => {
        if (!String(settings.general.site_name || '').trim()) {
            Alert.alert('Thiếu thông tin', 'Vui lòng nhập Tên cụm sân / thương hiệu.');
            return;
        }
        setSaving(true);
        try {
            const payload = {
                ...settings,
                booking: {
                    ...settings.booking,
                    qr_hold_minutes: Number(settings.booking.qr_hold_minutes) || 10,
                    deposit_percent: Math.min(100, Math.max(0, Number(settings.booking.deposit_percent) || 0)),
                    cancel_before_hours: Number(settings.booking.cancel_before_hours) || 0,
                },
                security: {
                    ...settings.security,
                    otp_expire_minutes: Number(settings.security.otp_expire_minutes) || 10,
                    otp_cooldown_seconds: Number(settings.security.otp_cooldown_seconds) || 45,
                    log_retention_days: Math.max(7, Number(settings.security.log_retention_days) || 90),
                },
            };
            const res = await updateSystemSettingsApi(payload);
            if (res?.settings) setSettings(mergeWithDefaults(res.settings));
            Alert.alert('Thành công', res?.message || 'Đã lưu cài đặt hệ thống!');
        } catch (e) {
            Alert.alert('Lỗi', e.response?.data?.error || 'Không thể lưu cài đặt hệ thống.');
        } finally {
            setSaving(false);
        }
    };

    const handleReset = () => {
        Alert.alert(
            'Đặt lại mặc định',
            'Khôi phục toàn bộ cấu hình hệ thống về giá trị mặc định ban đầu?',
            [
                { text: 'Hủy', style: 'cancel' },
                {
                    text: 'Đặt lại',
                    style: 'destructive',
                    onPress: async () => {
                        setResetting(true);
                        try {
                            const res = await resetSystemSettingsApi();
                            setSettings(mergeWithDefaults(res?.settings || DEFAULT_SETTINGS));
                            Alert.alert('Thành công', res?.message || 'Đã đặt lại cấu hình về mặc định.');
                        } catch (e) {
                            Alert.alert('Lỗi', e.response?.data?.error || 'Không thể đặt lại cấu hình.');
                        } finally {
                            setResetting(false);
                        }
                    },
                },
            ]
        );
    };

    const handleCleanupLogs = () => {
        Alert.alert(
            'Dọn dẹp nhật ký cũ',
            'Xóa các bản ghi nhật ký cũ hơn 90 ngày khỏi cơ sở dữ liệu?',
            [
                { text: 'Hủy', style: 'cancel' },
                {
                    text: 'Dọn dẹp',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const res = await cleanupAuditLogsApi(90);
                            Alert.alert('Thành công', res?.message || 'Đã dọn dẹp nhật ký cũ.');
                            loadLogs();
                        } catch (e) {
                            Alert.alert('Lỗi', e.response?.data?.error || 'Không thể dọn nhật ký.');
                        }
                    },
                },
            ]
        );
    };

    const formatTime = (iso) => {
        if (!iso) return '—';
        const d = new Date(iso);
        return `${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} • ${d.toLocaleDateString('vi-VN')}`;
    };

    const renderLogItem = ({ item }) => {
        const isSuccess = item.status !== 'failed';
        return (
            <View style={styles.logCard}>
                <View style={styles.logTopRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <View style={[styles.statusPill, { backgroundColor: isSuccess ? '#dcfce7' : '#fee2e2' }]}>
                            <Text style={[styles.statusText, { color: isSuccess ? '#15803d' : '#b91c1c' }]}>
                                {isSuccess ? 'Thành công' : 'Thất bại'}
                            </Text>
                        </View>
                        <Text style={styles.moduleBadge}>{MODULE_LABELS[item.module] || item.module || 'Hệ thống'}</Text>
                    </View>
                    <Text style={styles.timeText}>{formatTime(item.created_at)}</Text>
                </View>
                <Text style={styles.descText}>{item.description || `${item.action} ${item.target_label || ''}`}</Text>
                <View style={styles.metaRow}>
                    <Text style={styles.metaText} numberOfLines={1}>
                        <Ionicons name="person-outline" size={11} color="#64748b" /> {item.actor_name || 'Hệ thống'} ({item.actor_role || 'system'})
                    </Text>
                    {!!item.ip_address && <Text style={styles.ipText}>{item.ip_address}</Text>}
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={20} color="#0f172a" />
                </TouchableOpacity>
                <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.headerSub}>QUẢN TRỊ HỆ THỐNG</Text>
                    <Text style={styles.headerTitle}>
                        {mainTab === 'settings' ? 'Cài đặt hệ thống' : 'Nhật ký hệ thống'}
                    </Text>
                </View>

                {mainTab === 'settings' ? (
                    <TouchableOpacity
                        style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                        onPress={handleSave}
                        disabled={saving || loadingSettings}
                    >
                        {saving ? (
                            <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                            <>
                                <Ionicons name="save-outline" size={15} color="#ffffff" />
                                <Text style={styles.saveBtnText}>Lưu</Text>
                            </>
                        )}
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity style={styles.cleanupBtn} onPress={handleCleanupLogs}>
                        <Ionicons name="trash-outline" size={16} color="#b91c1c" />
                    </TouchableOpacity>
                )}
            </View>

            {/* 2 Main Tabs: Cài đặt hệ thống | Nhật ký hệ thống */}
            <View style={styles.tabBar}>
                <TouchableOpacity
                    style={[styles.tabPill, mainTab === 'settings' && styles.tabPillActive]}
                    onPress={() => setMainTab('settings')}
                    activeOpacity={0.85}
                >
                    <Ionicons name="settings-outline" size={15} color={mainTab === 'settings' ? '#ffffff' : '#64748b'} />
                    <Text style={[styles.tabText, mainTab === 'settings' && styles.tabTextActive]}>Cài đặt hệ thống</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tabPill, mainTab === 'logs' && styles.tabPillActive]}
                    onPress={() => setMainTab('logs')}
                    activeOpacity={0.85}
                >
                    <Ionicons name="document-text-outline" size={15} color={mainTab === 'logs' ? '#ffffff' : '#64748b'} />
                    <Text style={[styles.tabText, mainTab === 'logs' && styles.tabTextActive]}>Nhật ký hệ thống</Text>
                </TouchableOpacity>
            </View>

            {mainTab === 'settings' ? (
                loadingSettings ? (
                    <View style={styles.centerBox}>
                        <ActivityIndicator size="large" color="#006b2c" />
                        <Text style={styles.loadingText}>Đang tải cấu hình hệ thống...</Text>
                    </View>
                ) : (
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshingSettings}
                                onRefresh={() => {
                                    setRefreshingSettings(true);
                                    loadSettings();
                                }}
                                colors={['#006b2c']}
                            />
                        }
                    >
                        {/* 1. Thông tin chung */}
                        <View style={styles.card}>
                            <View style={styles.sectionHeader}>
                                <Ionicons name="business-outline" size={16} color="#006b2c" />
                                <Text style={styles.sectionTitle}>1. Thông tin cụm sân & Liên hệ</Text>
                            </View>

                            <Text style={styles.label}>Tên cụm sân / thương hiệu *</Text>
                            <TextInput style={styles.input} value={String(settings.general.site_name || '')} onChangeText={(v) => updateField('general', 'site_name', v)} />

                            <Text style={styles.label}>Hotline hỗ trợ</Text>
                            <TextInput style={styles.input} keyboardType="phone-pad" value={String(settings.general.hotline || '')} onChangeText={(v) => updateField('general', 'hotline', v)} />

                            <Text style={styles.label}>Email liên hệ</Text>
                            <TextInput style={styles.input} keyboardType="email-address" autoCapitalize="none" value={String(settings.general.email || '')} onChangeText={(v) => updateField('general', 'email', v)} />

                            <Text style={styles.label}>Địa chỉ cụm sân</Text>
                            <TextInput style={styles.input} value={String(settings.general.address || '')} onChangeText={(v) => updateField('general', 'address', v)} />

                            <View style={styles.row2}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>Giờ mở cửa</Text>
                                    <TextInput style={styles.input} value={String(settings.general.open_time || '')} onChangeText={(v) => updateField('general', 'open_time', v)} placeholder="05:00" />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>Giờ đóng cửa</Text>
                                    <TextInput style={styles.input} value={String(settings.general.close_time || '')} onChangeText={(v) => updateField('general', 'close_time', v)} placeholder="23:00" />
                                </View>
                            </View>

                            <Text style={styles.label}>Thông báo chạy trên trang chủ</Text>
                            <TextInput
                                style={[styles.input, { minHeight: 62, textAlignVertical: 'top' }]}
                                multiline
                                placeholder="Để trống nếu không hiển thị thông báo..."
                                placeholderTextColor="#94a3b8"
                                value={String(settings.general.announcement || '')}
                                onChangeText={(v) => updateField('general', 'announcement', v)}
                            />
                        </View>

                        {/* 2. Quy tắc đặt sân */}
                        <View style={styles.card}>
                            <View style={styles.sectionHeader}>
                                <Ionicons name="calendar-outline" size={16} color="#006b2c" />
                                <Text style={styles.sectionTitle}>2. Quy tắc đặt sân & Vận hành</Text>
                            </View>

                            <View style={styles.row2}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>Giữ chỗ QR (phút)</Text>
                                    <TextInput style={styles.input} keyboardType="numeric" value={String(settings.booking.qr_hold_minutes ?? 10)} onChangeText={(v) => updateField('booking', 'qr_hold_minutes', v)} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>Tỷ lệ cọc (%)</Text>
                                    <TextInput style={styles.input} keyboardType="numeric" value={String(settings.booking.deposit_percent ?? 50)} onChangeText={(v) => updateField('booking', 'deposit_percent', v)} />
                                </View>
                            </View>

                            <Text style={styles.label}>Cho phép hủy trước giờ đá (giờ)</Text>
                            <TextInput style={styles.input} keyboardType="numeric" value={String(settings.booking.cancel_before_hours ?? 2)} onChangeText={(v) => updateField('booking', 'cancel_before_hours', v)} />

                            <View style={styles.switchRow}>
                                <View style={{ flex: 1, paddingRight: 12 }}>
                                    <Text style={styles.switchTitle}>Cho phép khách tự hủy đơn</Text>
                                    <Text style={styles.switchSub}>Khách tự hủy trước thời hạn quy định</Text>
                                </View>
                                <Switch value={Boolean(settings.booking.allow_customer_cancel)} onValueChange={(v) => updateField('booking', 'allow_customer_cancel', v)} trackColor={{ true: '#006b2c' }} />
                            </View>

                            <View style={[styles.switchRow, { borderBottomWidth: 0 }]}>
                                <View style={{ flex: 1, paddingRight: 12 }}>
                                    <Text style={styles.switchTitle}>Tự động báo vệ sinh sau ca đá</Text>
                                    <Text style={styles.switchSub}>Chuyển sân sang cần dọn khi trận kết thúc</Text>
                                </View>
                                <Switch value={Boolean(settings.booking.auto_cleaning_after_match)} onValueChange={(v) => updateField('booking', 'auto_cleaning_after_match', v)} trackColor={{ true: '#006b2c' }} />
                            </View>
                        </View>

                        {/* 3. Thanh toán & VietQR */}
                        <View style={styles.card}>
                            <View style={styles.sectionHeader}>
                                <Ionicons name="card-outline" size={16} color="#006b2c" />
                                <Text style={styles.sectionTitle}>3. Thanh toán & VietQR</Text>
                            </View>

                            <View style={styles.row2}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>Mã ngân hàng</Text>
                                    <TextInput style={styles.input} autoCapitalize="characters" value={String(settings.payment.bank_code || '')} onChangeText={(v) => updateField('payment', 'bank_code', v)} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>Tiền tố CK</Text>
                                    <TextInput style={styles.input} autoCapitalize="characters" value={String(settings.payment.transfer_prefix || '')} onChangeText={(v) => updateField('payment', 'transfer_prefix', v)} />
                                </View>
                            </View>

                            <Text style={styles.label}>Số tài khoản nhận tiền</Text>
                            <TextInput style={styles.input} value={String(settings.payment.bank_account_no || '')} onChangeText={(v) => updateField('payment', 'bank_account_no', v)} />

                            <Text style={styles.label}>Tên chủ tài khoản</Text>
                            <TextInput style={styles.input} autoCapitalize="characters" value={String(settings.payment.bank_account_name || '')} onChangeText={(v) => updateField('payment', 'bank_account_name', v)} />

                            <View style={styles.switchRow}>
                                <View style={{ flex: 1, paddingRight: 12 }}>
                                    <Text style={styles.switchTitle}>Bật thanh toán QR chuyển khoản</Text>
                                    <Text style={styles.switchSub}>Hiển thị mã VietQR tự động xác nhận</Text>
                                </View>
                                <Switch value={Boolean(settings.payment.enable_qr_payment)} onValueChange={(v) => updateField('payment', 'enable_qr_payment', v)} trackColor={{ true: '#006b2c' }} />
                            </View>

                            <View style={[styles.switchRow, { borderBottomWidth: 0 }]}>
                                <View style={{ flex: 1, paddingRight: 12 }}>
                                    <Text style={styles.switchTitle}>Bật thanh toán tiền mặt tại quầy</Text>
                                    <Text style={styles.switchSub}>Cho phép thu ngân xác nhận tiền mặt</Text>
                                </View>
                                <Switch value={Boolean(settings.payment.enable_cash_payment)} onValueChange={(v) => updateField('payment', 'enable_cash_payment', v)} trackColor={{ true: '#006b2c' }} />
                            </View>
                        </View>

                        {/* 4. Bảo mật, OTP & Bảo trì */}
                        <View style={styles.card}>
                            <View style={styles.sectionHeader}>
                                <Ionicons name="shield-checkmark-outline" size={16} color="#006b2c" />
                                <Text style={styles.sectionTitle}>4. Bảo mật, OTP & Bảo trì</Text>
                            </View>

                            <View style={styles.switchRow}>
                                <View style={{ flex: 1, paddingRight: 12 }}>
                                    <Text style={styles.switchTitle}>Chế độ bảo trì hệ thống</Text>
                                    <Text style={styles.switchSub}>Tạm ngưng truy cập đặt sân khi bảo trì</Text>
                                </View>
                                <Switch value={Boolean(settings.security.maintenance_mode)} onValueChange={(v) => updateField('security', 'maintenance_mode', v)} trackColor={{ true: '#ef4444' }} />
                            </View>

                            <Text style={styles.label}>Nội dung thông báo bảo trì</Text>
                            <TextInput
                                style={[styles.input, { minHeight: 58, textAlignVertical: 'top' }]}
                                multiline
                                value={String(settings.security.maintenance_message || '')}
                                onChangeText={(v) => updateField('security', 'maintenance_message', v)}
                            />

                            <View style={styles.row2}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>Hiệu lực OTP (phút)</Text>
                                    <TextInput style={styles.input} keyboardType="numeric" value={String(settings.security.otp_expire_minutes ?? 10)} onChangeText={(v) => updateField('security', 'otp_expire_minutes', v)} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>Chờ gửi lại OTP (s)</Text>
                                    <TextInput style={styles.input} keyboardType="numeric" value={String(settings.security.otp_cooldown_seconds ?? 45)} onChangeText={(v) => updateField('security', 'otp_cooldown_seconds', v)} />
                                </View>
                            </View>

                            <Text style={styles.label}>Thời gian lưu Nhật ký hoạt động (ngày)</Text>
                            <TextInput style={styles.input} keyboardType="numeric" value={String(settings.security.log_retention_days ?? 90)} onChangeText={(v) => updateField('security', 'log_retention_days', v)} />
                        </View>
                    </ScrollView>
                )
            ) : (
                <View style={{ flex: 1 }}>
                    <View style={styles.kpiRow}>
                        <View style={styles.kpiBox}>
                            <Text style={styles.kpiLabel}>Hôm nay</Text>
                            <Text style={styles.kpiVal}>{logStats.today_count ?? logs.length}</Text>
                        </View>
                        <View style={styles.kpiBox}>
                            <Text style={styles.kpiLabel}>Quản trị</Text>
                            <Text style={[styles.kpiVal, { color: '#0284c7' }]}>{logStats.admin_count ?? 0}</Text>
                        </View>
                        <View style={styles.kpiBox}>
                            <Text style={styles.kpiLabel}>Lỗi</Text>
                            <Text style={[styles.kpiVal, { color: '#dc2626' }]}>{logStats.failed_count ?? 0}</Text>
                        </View>
                    </View>

                    <View style={styles.filterBar}>
                        <View style={styles.searchWrap}>
                            <Ionicons name="search" size={16} color="#64748b" />
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Tìm theo người thao tác, nội dung..."
                                placeholderTextColor="#94a3b8"
                                value={logSearch}
                                onChangeText={setLogSearch}
                                onSubmitEditing={loadLogs}
                                returnKeyType="search"
                            />
                            {logSearch.length > 0 && (
                                <TouchableOpacity onPress={() => { setLogSearch(''); setTimeout(loadLogs, 50); }}>
                                    <Ionicons name="close-circle" size={16} color="#94a3b8" />
                                </TouchableOpacity>
                            )}
                        </View>
                        <View style={styles.pillRow}>
                            {[
                                { key: 'all', label: 'Tất cả' },
                                { key: 'success', label: 'Thành công' },
                                { key: 'failed', label: 'Thất bại' },
                            ].map((f) => {
                                const active = logStatusFilter === f.key;
                                return (
                                    <TouchableOpacity
                                        key={f.key}
                                        style={[styles.pill, active && styles.pillActive]}
                                        onPress={() => setLogStatusFilter(f.key)}
                                    >
                                        <Text style={[styles.pillText, active && styles.pillTextActive]}>{f.label}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>

                    {loadingLogs ? (
                        <View style={styles.centerBox}>
                            <ActivityIndicator size="large" color="#006b2c" />
                        </View>
                    ) : (
                        <FlatList
                            data={logs}
                            keyExtractor={(item, idx) => String(item.id || idx)}
                            renderItem={renderLogItem}
                            contentContainerStyle={{ padding: 14, gap: 10 }}
                            refreshControl={<RefreshControl refreshing={refreshingLogs} onRefresh={() => { setRefreshingLogs(true); loadLogs(); }} colors={['#006b2c']} />}
                            ListEmptyComponent={
                                <View style={styles.centerBox}>
                                    <Ionicons name="document-text-outline" size={40} color="#94a3b8" />
                                    <Text style={{ color: '#64748b', marginTop: 8 }}>Chưa có nhật ký nào</Text>
                                </View>
                            }
                        />
                    )}
                </View>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#f8fafc' },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', gap: 8 },
    backBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
    headerSub: { fontSize: 10, fontWeight: '800', color: '#006b2c', letterSpacing: 0.6 },
    headerTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
    resetBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
    saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#006b2c', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
    saveBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
    cleanupBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#fee2e2', alignItems: 'center', justifyContent: 'center' },
    refreshBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f0fdf4', alignItems: 'center', justifyContent: 'center' },
    tabBar: { flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 10, gap: 8, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
    tabPill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 9, borderRadius: 10, backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0' },
    tabPillActive: { backgroundColor: '#006b2c', borderColor: '#006b2c' },
    tabText: { fontSize: 12, fontWeight: '700', color: '#64748b' },
    tabTextActive: { color: '#ffffff' },
    centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 },
    loadingText: { marginTop: 10, color: '#64748b', fontSize: 13 },
    scrollContent: { padding: 14, gap: 12, paddingBottom: 32 },
    card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#e2e8f0' },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
    sectionTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
    label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4, marginTop: 10 },
    input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#0f172a' },
    row2: { flexDirection: 'row', gap: 10 },
    switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', marginTop: 6 },
    switchTitle: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
    switchSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
    kpiRow: { flexDirection: 'row', paddingHorizontal: 14, paddingTop: 12, gap: 8 },
    kpiBox: { flex: 1, backgroundColor: '#ffffff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e2e8f0' },
    kpiLabel: { fontSize: 11, color: '#64748b', fontWeight: '600' },
    kpiVal: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginTop: 2 },
    filterBar: { paddingHorizontal: 14, paddingTop: 10, gap: 8 },
    searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, paddingHorizontal: 12, gap: 8 },
    searchInput: { flex: 1, paddingVertical: 9, fontSize: 13, color: '#0f172a' },
    pillRow: { flexDirection: 'row', gap: 8 },
    pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e2e8f0' },
    pillActive: { backgroundColor: '#006b2c', borderColor: '#006b2c' },
    pillText: { fontSize: 12, fontWeight: '700', color: '#64748b' },
    pillTextActive: { color: '#ffffff' },
    logCard: { backgroundColor: '#ffffff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#e2e8f0' },
    logTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
    statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
    statusText: { fontSize: 10, fontWeight: '800' },
    timeText: { fontSize: 11, color: '#64748b' },
    descText: { fontSize: 13, fontWeight: '600', color: '#0f172a', lineHeight: 18 },
    metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f1f5f9', gap: 8 },
    metaText: { fontSize: 11, color: '#64748b', flex: 1 },
    ipText: { fontSize: 10, color: '#94a3b8' },
    moduleBadge: { fontSize: 10, fontWeight: '700', color: '#0369a1', backgroundColor: '#e0f2fe', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
});
