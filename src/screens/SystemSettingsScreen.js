import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TextInput,
    TouchableOpacity,
    Switch,
    ActivityIndicator,
    Alert,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getSystemSettingsApi, updateSystemSettingsApi } from '../api/systemApi';

export default function SystemSettingsScreen({ navigation }) {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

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
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        loadSettings();
    }, []);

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

    return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                    <Ionicons name="arrow-back" size={20} color="#0f172a" />
                </TouchableOpacity>
                <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.headerSub}>HỆ THỐNG</Text>
                    <Text style={styles.headerTitle}>Cài đặt hệ thống</Text>
                </View>
                <TouchableOpacity
                    style={[styles.saveBtn, saving && { opacity: 0.7 }]}
                    onPress={handleSave}
                    disabled={saving || loading}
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
            </View>

            {loading ? (
                <View style={styles.centerBox}>
                    <ActivityIndicator size="large" color="#006b2c" />
                    <Text style={styles.loadingText}>Đang tải cấu hình...</Text>
                </View>
            ) : (
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadSettings(); }} colors={['#006b2c']} />}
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
    centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { marginTop: 10, color: '#64748b', fontSize: 13 },
    scrollContent: { padding: 16, gap: 14 },
    card: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#e2e8f0' },
    sectionTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginBottom: 12 },
    label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4, marginTop: 8 },
    input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#0f172a' },
    switchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
    switchTitle: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
    switchSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
});
