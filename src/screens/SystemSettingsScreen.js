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
import { getSystemSettingsApi, updateSystemSettingsApi, getAuditLogsApi } from '../api/systemApi';

export default function SystemSettingsScreen({ navigation, route }) {
    const initialTab = route?.params?.initialTab === 'logs' ? 'logs' : 'settings';
    const [activeTab, setActiveTab] = useState(initialTab);

    // ── TAB 1: CÀI ĐẶT HỆ THỐNG ──
    const [loadingSettings, setLoadingSettings] = useState(true);
    const [saving, setSaving] = useState(false);
    const [refreshingSettings, setRefreshingSettings] = useState(false);

    const [systemName, setSystemName] = useState('');
    const [fieldName, setFieldName] = useState('');
    const [hotline, setHotline] = useState('');
    const [contactEmail, setContactEmail] = useState('');
    const [address, setAddress] = useState('');
    const [openHours, setOpenHours] = useState('');
    const [depositPercent, setDepositPercent] = useState('30');
    const [maintenanceMode, setMaintenanceMode] = useState(false);
    const [allowGuestBooking, setAllowGuestBooking] = useState(true);
    const [emailNotifications, setEmailNotifications] = useState(true);

    // ── TAB 2: NHẬT KÝ HỆ THỐNG ──
    const [logs, setLogs] = useState([]);
    const [logStats, setLogStats] = useState({});
    const [loadingLogs, setLoadingLogs] = useState(true);
    const [refreshingLogs, setRefreshingLogs] = useState(false);
    const [logSearch, setLogSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const loadSettings = async () => {
        try {
            const data = await getSystemSettingsApi();
            const s = data?.settings || data || {};
            setSystemName(s.system_name || '');
            setFieldName(s.field_name || '');
            setHotline(s.contact_phone || s.hotline || '');
            setContactEmail(s.contact_email || '');
            setAddress(s.address || '');
            setOpenHours(s.open_hours || '');
            setDepositPercent(String(s.deposit_percent ?? 30));
            setMaintenanceMode(Boolean(s.maintenance_mode));
            setAllowGuestBooking(s.allow_guest_booking !== false);
            setEmailNotifications(s.email_notifications !== false);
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
            if (statusFilter !== 'all') params.status = statusFilter;
            const data = await getAuditLogsApi(params);
            setLogs(data?.results || data?.logs || (Array.isArray(data) ? data : []));
            setLogStats(data?.stats || {});
        } catch (e) {
            console.warn('Lỗi tải nhật ký hệ thống:', e.message);
        } finally {
            setLoadingLogs(false);
            setRefreshingLogs(false);
        }
    };

    useEffect(() => {
        loadSettings();
    }, []);

    useEffect(() => {
        if (activeTab === 'logs') {
            loadLogs();
        }
    }, [activeTab, statusFilter]);

    const handleSave = async () => {
        if (!systemName.trim() || !fieldName.trim()) {
            Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên hệ thống và tên cụm sân.');
            return;
        }
        setSaving(true);
        try {
            await updateSystemSettingsApi({
                system_name: systemName.trim(),
                field_name: fieldName.trim(),
                contact_phone: hotline.trim(),
                contact_email: contactEmail.trim(),
                address: address.trim(),
                open_hours: openHours.trim(),
                deposit_percent: Math.min(100, Math.max(0, parseInt(depositPercent, 10) || 0)),
                maintenance_mode: maintenanceMode,
                allow_guest_booking: allowGuestBooking,
                email_notifications: emailNotifications,
            });
            Alert.alert('Thành công', 'Đã lưu cài đặt hệ thống!');
        } catch (e) {
            Alert.alert('Lỗi', e.response?.data?.error || 'Không thể lưu cài đặt hệ thống.');
        } finally {
            setSaving(false);
        }
    };

    const formatLogTime = (iso) => {
        if (!iso) return '—';
        const d = new Date(iso);
        if (isNaN(d.getTime())) return String(iso);
        return `${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} • ${d.toLocaleDateString('vi-VN')}`;
    };

    const renderLogItem = ({ item }) => {
        const isSuccess = item.status !== 'failed';
        return (
            <View style={styles.logCard}>
                <View style={styles.logTopRow}>
                    <View style={[styles.statusPill, { backgroundColor: isSuccess ? '#dcfce7' : '#fee2e2' }]}>
                        <Text style={[styles.statusText, { color: isSuccess ? '#15803d' : '#b91c1c' }]}>
                            {isSuccess ? 'Thành công' : 'Thất bại'}
                        </Text>
                    </View>
                    <Text style={styles.timeText}>{formatLogTime(item.created_at)}</Text>
                </View>

                <Text style={styles.descText}>{item.description || `${item.action || ''} ${item.target_label || ''}`}</Text>

                <View style={styles.metaRow}>
                    <Text style={styles.metaText}>
                        <Ionicons name="person-outline" size={11} color="#64748b" /> {item.actor_name || 'Hệ thống'} ({item.actor_role || 'system'})
                    </Text>
                    <Text style={styles.moduleBadge}>{item.module || 'system'}</Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            {/* Header */}
            <View style={styles.header}>
                {navigation.canGoBack() && (
                    <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={20} color="#0f172a" />
                    </TouchableOpacity>
                )}
                <View style={{ flex: 1, marginLeft: navigation.canGoBack() ? 10 : 0 }}>
                    <Text style={styles.headerSub}>QUẢN TRỊ HỆ THỐNG</Text>
                    <Text style={styles.headerTitle}>Hệ thống</Text>
                </View>

                {activeTab === 'settings' ? (
                    <TouchableOpacity
                        style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                        onPress={handleSave}
                        disabled={saving || loadingSettings}
                    >
                        {saving ? (
                            <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                            <>
                                <Ionicons name="save-outline" size={16} color="#ffffff" />
                                <Text style={styles.saveBtnText}>Lưu</Text>
                            </>
                        )}
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={styles.refreshBtn}
                        onPress={() => {
                            setRefreshingLogs(true);
                            loadLogs();
                        }}
                    >
                        <Ionicons name="refresh" size={18} color="#006b2c" />
                    </TouchableOpacity>
                )}
            </View>

            {/* 2 Tab Chuẩn App: Cài đặt hệ thống | Nhật ký hệ thống */}
            <View style={styles.tabContainer}>
                <TouchableOpacity
                    style={[styles.tabButton, activeTab === 'settings' && styles.tabButtonActive]}
                    onPress={() => setActiveTab('settings')}
                    activeOpacity={0.8}
                >
                    <Ionicons
                        name="settings-outline"
                        size={16}
                        color={activeTab === 'settings' ? '#006b2c' : '#64748b'}
                    />
                    <Text style={[styles.tabButtonText, activeTab === 'settings' && styles.tabButtonTextActive]}>
                        Cài đặt hệ thống
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.tabButton, activeTab === 'logs' && styles.tabButtonActive]}
                    onPress={() => setActiveTab('logs')}
                    activeOpacity={0.8}
                >
                    <Ionicons
                        name="document-text-outline"
                        size={16}
                        color={activeTab === 'logs' ? '#006b2c' : '#64748b'}
                    />
                    <Text style={[styles.tabButtonText, activeTab === 'logs' && styles.tabButtonTextActive]}>
                        Nhật ký hệ thống
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Nội dung Tab */}
            {activeTab === 'settings' ? (
                loadingSettings ? (
                    <View style={styles.centerBox}>
                        <ActivityIndicator size="large" color="#006b2c" />
                        <Text style={styles.loadingText}>Đang tải cấu hình...</Text>
                    </View>
                ) : (
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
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
                        <View style={styles.card}>
                            <Text style={styles.sectionTitle}>Thông tin cụm sân & Liên hệ</Text>

                            <Text style={styles.label}>Tên hệ thống *</Text>
                            <TextInput style={styles.input} value={systemName} onChangeText={setSystemName} placeholder="VD: Hệ thống đặt sân thông minh" />

                            <Text style={styles.label}>Tên sân bóng *</Text>
                            <TextInput style={styles.input} value={fieldName} onChangeText={setFieldName} placeholder="VD: Sân Bóng Hải Châu" />

                            <Text style={styles.label}>Số điện thoại / Hotline</Text>
                            <TextInput style={styles.input} value={hotline} onChangeText={setHotline} keyboardType="phone-pad" placeholder="0905 123 456" />

                            <Text style={styles.label}>Email liên hệ</Text>
                            <TextInput style={styles.input} value={contactEmail} onChangeText={setContactEmail} keyboardType="email-address" autoCapitalize="none" placeholder="contact@sanbong.vn" />

                            <Text style={styles.label}>Địa chỉ</Text>
                            <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="Hải Châu, Đà Nẵng" />

                            <Text style={styles.label}>Giờ mở cửa</Text>
                            <TextInput style={styles.input} value={openHours} onChangeText={setOpenHours} placeholder="05:00 - 23:00" />

                            <Text style={styles.label}>Tỷ lệ đặt cọc mặc định (%)</Text>
                            <TextInput style={styles.input} value={depositPercent} onChangeText={setDepositPercent} keyboardType="numeric" placeholder="30" />
                        </View>

                        <View style={styles.card}>
                            <Text style={styles.sectionTitle}>Vận hành & Thông báo</Text>

                            <View style={styles.switchRow}>
                                <View style={{ flex: 1, paddingRight: 12 }}>
                                    <Text style={styles.switchTitle}>Chế độ bảo trì hệ thống</Text>
                                    <Text style={styles.switchSub}>Tạm ngưng đặt sân online khi bảo trì</Text>
                                </View>
                                <Switch value={maintenanceMode} onValueChange={setMaintenanceMode} trackColor={{ true: '#ef4444' }} />
                            </View>

                            <View style={styles.switchRow}>
                                <View style={{ flex: 1, paddingRight: 12 }}>
                                    <Text style={styles.switchTitle}>Cho phép khách vãng lai</Text>
                                    <Text style={styles.switchSub}>Cho phép đặt sân không cần đăng ký tài khoản</Text>
                                </View>
                                <Switch value={allowGuestBooking} onValueChange={setAllowGuestBooking} trackColor={{ true: '#006b2c' }} />
                            </View>

                            <View style={[styles.switchRow, { borderBottomWidth: 0 }]}>
                                <View style={{ flex: 1, paddingRight: 12 }}>
                                    <Text style={styles.switchTitle}>Thông báo Email tự động</Text>
                                    <Text style={styles.switchSub}>Gửi email xác nhận đặt sân & OTP</Text>
                                </View>
                                <Switch value={emailNotifications} onValueChange={setEmailNotifications} trackColor={{ true: '#006b2c' }} />
                            </View>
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
                                <TouchableOpacity onPress={() => { setLogSearch(''); }}>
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
                                const active = statusFilter === f.key;
                                return (
                                    <TouchableOpacity
                                        key={f.key}
                                        style={[styles.pill, active && styles.pillActive]}
                                        onPress={() => setStatusFilter(f.key)}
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
                            <Text style={styles.loadingText}>Đang tải nhật ký...</Text>
                        </View>
                    ) : (
                        <FlatList
                            data={logs}
                            keyExtractor={(item, idx) => String(item.id || idx)}
                            renderItem={renderLogItem}
                            contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
                            refreshControl={
                                <RefreshControl
                                    refreshing={refreshingLogs}
                                    onRefresh={() => {
                                        setRefreshingLogs(true);
                                        loadLogs();
                                    }}
                                    colors={['#006b2c']}
                                />
                            }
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
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
    backBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
    headerSub: { fontSize: 10, fontWeight: '800', color: '#006b2c', letterSpacing: 0.6 },
    headerTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
    saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#006b2c', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
    saveBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
    refreshBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f0fdf4', alignItems: 'center', justifyContent: 'center' },
    tabContainer: {
        flexDirection: 'row',
        backgroundColor: '#ffffff',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
        gap: 8,
    },
    tabButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 9,
        paddingHorizontal: 8,
        borderRadius: 10,
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        gap: 6,
    },
    tabButtonActive: {
        backgroundColor: '#f0fdf4',
        borderColor: '#006b2c',
    },
    tabButtonText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#64748b',
    },
    tabButtonTextActive: {
        color: '#006b2c',
        fontWeight: '800',
    },
    centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 },
    loadingText: { marginTop: 10, color: '#64748b', fontSize: 13 },
    scrollContent: { padding: 16, gap: 14, paddingBottom: 40 },
    card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#e2e8f0' },
    sectionTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginBottom: 12 },
    label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4, marginTop: 8 },
    input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#0f172a' },
    switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
    switchTitle: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
    switchSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
    kpiRow: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12, gap: 8 },
    kpiBox: { flex: 1, backgroundColor: '#ffffff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e2e8f0' },
    kpiLabel: { fontSize: 11, color: '#64748b', fontWeight: '600' },
    kpiVal: { fontSize: 18, fontWeight: '800', color: '#0f172a', marginTop: 2 },
    filterBar: { paddingHorizontal: 16, paddingTop: 10, gap: 8 },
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
    metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
    metaText: { fontSize: 11, color: '#64748b' },
    moduleBadge: { fontSize: 10, fontWeight: '700', color: '#0369a1', backgroundColor: '#e0f2fe', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
});
