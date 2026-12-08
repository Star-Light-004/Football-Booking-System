import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const ROLE_META = {
    admin: { title: 'Quản Trị Viên', desc: 'Toàn quyền quản trị hệ thống & cấu hình', icon: 'shield-checkmark' },
    field_owner: { title: 'Chủ Sân Bóng', desc: 'Quản lý tài sản, doanh thu & điều phối', icon: 'business' },
    field_manager: { title: 'Quản Lý Cụm Sân', desc: 'Giám sát vận hành, nhân sự & lịch đấu', icon: 'briefcase' },
    receptionist: { title: 'Lễ Tân Tiếp Đón', desc: 'Tiếp đón khách, đặt sân quầy & điều phối', icon: 'person' },
    cashier: { title: 'Nhân Viên Thu Ngân', desc: 'Quản lý thu chi ca trực & đối soát', icon: 'card' },
    service_staff: { title: 'Nhân Viên Kho & Dịch Vụ', desc: 'Quản lý F&B, nước giải khát & phụ kiện', icon: 'cube' },
    cleaner: { title: 'Nhân Viên Vệ Sinh', desc: 'Dọn dẹp mặt cỏ & quản lý đồ thất lạc', icon: 'sparkles' },
    maintenance: { title: 'Kỹ Thuật & Bảo Trì', desc: 'Sửa chữa đèn, lưới & bảo trì mặt sân', icon: 'construct' },
};

export default function UserProfileModal({ visible, user, onClose, onLogout }) {
    if (!visible) return null;

    const roleKey = String(user?.role || 'admin').toLowerCase();
    const roleMeta = ROLE_META[roleKey] || { title: roleKey, desc: 'Nhân sự vận hành hệ thống', icon: 'person-circle' };
    const fullName = user?.fullname || user?.full_name || user?.name || user?.username || 'Nhân sự';
    const initials = fullName.slice(0, 2).toUpperCase();
    const isActive = user?.is_active !== false && user?.status !== 'blocked';

    const detailRows = [
        { icon: 'person-outline', label: 'Họ và tên', value: fullName },
        { icon: 'at-outline', label: 'Tên đăng nhập', value: user?.username || '—' },
        { icon: 'shield-checkmark-outline', label: 'Vai trò', value: roleMeta.title },
        { icon: 'call-outline', label: 'Số điện thoại', value: user?.phone || 'Chưa cập nhật' },
        { icon: 'mail-outline', label: 'Email', value: user?.email || 'Chưa cập nhật' },
        { icon: 'business-outline', label: 'Cụm sân làm việc', value: 'Cụm Sân Bóng Hải Châu, Đà Nẵng' },
        { icon: 'radio-button-on-outline', label: 'Trạng thái', value: isActive ? 'Đang hoạt động' : 'Tạm khóa' },
    ];

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
                <View style={styles.sheet} onStartShouldSetResponder={() => true}>
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>Thông Tin Tài Khoản</Text>
                        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                            <Ionicons name="close" size={20} color="#0f172a" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 460 }}>
                        {/* Hero Summary */}
                        <View style={styles.heroCard}>
                            <View style={styles.avatarBox}>
                                <Text style={styles.avatarText}>{initials}</Text>
                            </View>
                            <View style={{ flex: 1, marginLeft: 12 }}>
                                <Text style={styles.heroName} numberOfLines={1}>{fullName}</Text>
                                <View style={styles.rolePill}>
                                    <Ionicons name={roleMeta.icon} size={12} color="#a7f3d0" />
                                    <Text style={styles.rolePillText}>{roleMeta.title}</Text>
                                </View>
                                <Text style={styles.heroDesc} numberOfLines={2}>{roleMeta.desc}</Text>
                            </View>
                        </View>

                        {/* Detail List */}
                        <View style={styles.detailCard}>
                            {detailRows.map((row, idx) => (
                                <View
                                    key={row.label}
                                    style={[styles.detailRow, idx === detailRows.length - 1 && { borderBottomWidth: 0 }]}
                                >
                                    <View style={styles.detailLeft}>
                                        <Ionicons name={row.icon} size={16} color="#006b2c" />
                                        <Text style={styles.detailLabel}>{row.label}</Text>
                                    </View>
                                    <Text style={styles.detailValue} numberOfLines={2}>{row.value}</Text>
                                </View>
                            ))}
                        </View>
                    </ScrollView>

                    {/* Footer Actions */}
                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.closeFooterBtn} onPress={onClose} activeOpacity={0.8}>
                            <Text style={styles.closeFooterText}>Đóng</Text>
                        </TouchableOpacity>
                        {typeof onLogout === 'function' && (
                            <TouchableOpacity
                                style={styles.logoutFooterBtn}
                                onPress={() => {
                                    onClose();
                                    onLogout();
                                }}
                                activeOpacity={0.85}
                            >
                                <Ionicons name="log-out-outline" size={16} color="#ffffff" />
                                <Text style={styles.logoutFooterText}>Đăng xuất</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </TouchableOpacity>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 18,
    },
    sheet: {
        width: '100%',
        maxWidth: 420,
        backgroundColor: '#ffffff',
        borderRadius: 20,
        padding: 18,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: '800',
        color: '#0f172a',
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: '#f1f5f9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    heroCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#064e3b',
        borderRadius: 16,
        padding: 14,
        marginBottom: 12,
    },
    avatarBox: {
        width: 50,
        height: 50,
        borderRadius: 16,
        backgroundColor: '#006b2c',
        borderWidth: 1.5,
        borderColor: 'rgba(167, 243, 208, 0.4)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        fontSize: 18,
        fontWeight: '800',
        color: '#ffffff',
    },
    heroName: {
        fontSize: 16,
        fontWeight: '800',
        color: '#ffffff',
    },
    rolePill: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 4,
        backgroundColor: 'rgba(255,255,255,0.14)',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 999,
        marginTop: 4,
    },
    rolePillText: {
        fontSize: 11,
        fontWeight: '700',
        color: '#a7f3d0',
    },
    heroDesc: {
        fontSize: 11,
        color: '#d1fae5',
        marginTop: 4,
        lineHeight: 15,
    },
    detailCard: {
        backgroundColor: '#f8fafc',
        borderRadius: 14,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
        gap: 12,
    },
    detailLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    detailLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748b',
    },
    detailValue: {
        flex: 1,
        textAlign: 'right',
        fontSize: 12.5,
        fontWeight: '700',
        color: '#0f172a',
    },
    footer: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 14,
    },
    closeFooterBtn: {
        flex: 1,
        paddingVertical: 11,
        borderRadius: 12,
        backgroundColor: '#f1f5f9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    closeFooterText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#475569',
    },
    logoutFooterBtn: {
        flex: 1,
        flexDirection: 'row',
        gap: 6,
        paddingVertical: 11,
        borderRadius: 12,
        backgroundColor: '#dc2626',
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoutFooterText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#ffffff',
    },
});
