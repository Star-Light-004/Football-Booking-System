import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * Unified Field Picker Modal used across AdminTimeslotsScreen and StaffBookingsScreen.
 */
export default function FieldPickerModal({
    visible,
    fields = [],
    selectedValue = 'all',
    allValue = 'all',
    valueMode = 'id', // 'id' | 'name'
    title = 'Chọn sân bóng',
    subtitle = 'DANH SÁCH SÂN BÓNG',
    onSelect,
    onClose,
}) {
    if (!visible) return null;

    const isAllSelected = selectedValue === allValue || !selectedValue;

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
                <View style={styles.card} onStartShouldSetResponder={() => true}>
                    <View style={styles.header}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.subHeader}>{subtitle}</Text>
                            <Text style={styles.mainHeader}>{title}</Text>
                        </View>
                        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                            <Ionicons name="close" size={19} color="#0f172a" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
                        <TouchableOpacity
                            style={[styles.row, isAllSelected && styles.rowActive]}
                            onPress={() => {
                                onSelect(allValue);
                                onClose();
                            }}
                            activeOpacity={0.8}
                        >
                            <View style={styles.rowLeft}>
                                <Ionicons name="apps" size={18} color={isAllSelected ? '#006b2c' : '#64748b'} />
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.rowTitle, isAllSelected && styles.rowTitleActive]}>
                                        Tất cả các sân ({fields.length} sân)
                                    </Text>
                                    <Text style={styles.rowSub}>Hiển thị dữ liệu toàn bộ cụm sân</Text>
                                </View>
                            </View>
                            {isAllSelected && <Ionicons name="checkmark-circle" size={20} color="#006b2c" />}
                        </TouchableOpacity>

                        {fields.map((f) => {
                            const fName = f.field_name || f.name || 'Sân bóng';
                            const itemVal = valueMode === 'name' ? fName : f.id;
                            const isSel = !isAllSelected && String(selectedValue) === String(itemVal);

                            return (
                                <TouchableOpacity
                                    key={f.id || fName}
                                    style={[styles.row, isSel && styles.rowActive]}
                                    onPress={() => {
                                        onSelect(itemVal, f);
                                        onClose();
                                    }}
                                    activeOpacity={0.8}
                                >
                                    <View style={styles.rowLeft}>
                                        <Ionicons name="football" size={18} color={isSel ? '#006b2c' : '#64748b'} />
                                        <View style={{ flex: 1 }}>
                                            <Text style={[styles.rowTitle, isSel && styles.rowTitleActive]} numberOfLines={1}>
                                                {fName}
                                            </Text>
                                            {f.field_type ? (
                                                <Text style={styles.rowSub}>{f.field_type}</Text>
                                            ) : null}
                                        </View>
                                    </View>
                                    {isSel && <Ionicons name="checkmark-circle" size={20} color="#006b2c" />}
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>
            </TouchableOpacity>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.52)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },
    card: {
        width: '100%',
        maxWidth: 420,
        maxHeight: '75%',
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
    subHeader: {
        fontSize: 10,
        fontWeight: '800',
        color: '#006b2c',
        letterSpacing: 0.6,
    },
    mainHeader: {
        fontSize: 16,
        fontWeight: '800',
        color: '#0f172a',
        marginTop: 1,
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: '#f1f5f9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 12,
        marginBottom: 8,
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    rowActive: {
        backgroundColor: '#f0fdf4',
        borderColor: '#006b2c',
    },
    rowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: 10,
        paddingRight: 8,
    },
    rowTitle: {
        fontSize: 13.5,
        fontWeight: '700',
        color: '#0f172a',
    },
    rowTitleActive: {
        color: '#006b2c',
        fontWeight: '800',
    },
    rowSub: {
        fontSize: 11,
        color: '#64748b',
        marginTop: 1,
    },
});
