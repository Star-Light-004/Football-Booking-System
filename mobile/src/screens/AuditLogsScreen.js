import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getAuditLogsApi, cleanupAuditLogsApi } from '../api/systemApi';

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

export default function AuditLogsScreen({ navigation }) {
    const [logs, setLogs] = useState([]);
    const [stats, setStats] = useState({});
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const loadLogs = async () => {
        try {
            const params = { page_size: 50 };
            if (search.trim()) params.search = search.trim();
            if (statusFilter !== 'all') params.status = statusFilter;
            const data = await getAuditLogsApi(params);
            setLogs(data?.logs || data?.results || (Array.isArray(data) ? data : []));
            setStats(data?.stats || {});
        } catch (e) {
            console.warn('Lỗi tải nhật ký:', e.message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        loadLogs();
    }, [statusFilter]);

    const handleCleanup = () => {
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
                    <Text style={styles.headerSub}>GIÁM SÁT HỆ THỐNG</Text>
                    <Text style={styles.headerTitle}>Nhật ký hoạt động</Text>
                </View>
                <TouchableOpacity style={styles.cleanupBtn} onPress={handleCleanup}>
                    <Ionicons name="trash-outline" size={16} color="#b91c1c" />
                </TouchableOpacity>
            </View>

            <View style={styles.kpiRow}>
                <View style={styles.kpiBox}>
                    <Text style={styles.kpiLabel}>Hôm nay</Text>
                    <Text style={styles.kpiVal}>{stats.today_count ?? logs.length}</Text>
                </View>
                <View style={styles.kpiBox}>
                    <Text style={styles.kpiLabel}>Quản trị</Text>
                    <Text style={[styles.kpiVal, { color: '#0284c7' }]}>{stats.admin_count ?? 0}</Text>
                </View>
                <View style={styles.kpiBox}>
                    <Text style={styles.kpiLabel}>Lỗi</Text>
                    <Text style={[styles.kpiVal, { color: '#dc2626' }]}>{stats.failed_count ?? 0}</Text>
                </View>
            </View>

            <View style={styles.filterBar}>
                <View style={styles.searchWrap}>
                    <Ionicons name="search" size={16} color="#64748b" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Tìm theo người thao tác, nội dung..."
                        placeholderTextColor="#94a3b8"
                        value={search}
                        onChangeText={setSearch}
                        onSubmitEditing={loadLogs}
                        returnKeyType="search"
                    />
                    {search.length > 0 && (
                        <TouchableOpacity onPress={() => { setSearch(''); setTimeout(loadLogs, 50); }}>
                            <Ionicons name="close-circle" size={16} color="#94a3b8" />
                        </TouchableOpacity>
                    )}
                </View>
                <View style={styles.pillRow}>
                    {[
                        { key: 'all', label: 'Tất cả' },
                        { key: 'success', label: 'Thành công' },
                        { key: 'failed', label: 'Thất bại' },
                    ].map(f => {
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

            {loading ? (
                <View style={styles.centerBox}>
                    <ActivityIndicator size="large" color="#006b2c" />
                </View>
            ) : (
                <FlatList
                    data={logs}
                    keyExtractor={(item, idx) => String(item.id || idx)}
                    renderItem={renderLogItem}
                    contentContainerStyle={{ padding: 14, gap: 10 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadLogs(); }} colors={['#006b2c']} />}
                    ListEmptyComponent={
                        <View style={styles.centerBox}>
                            <Ionicons name="document-text-outline" size={40} color="#94a3b8" />
                            <Text style={{ color: '#64748b', marginTop: 8 }}>Chưa có nhật ký nào</Text>
                        </View>
                    }
                />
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
    cleanupBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#fee2e2', alignItems: 'center', justifyContent: 'center' },
    refreshBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f0fdf4', alignItems: 'center', justifyContent: 'center' },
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
    centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 },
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
