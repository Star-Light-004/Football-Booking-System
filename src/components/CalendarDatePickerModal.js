import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * Unified Monthly Calendar Date Picker Modal used across AdminTimeslotsScreen and StaffBookingsScreen.
 */
export default function CalendarDatePickerModal({
    visible,
    selectedDate = '',
    allowAll = false,
    allLabel = 'Tất cả các ngày',
    markedDates = null, // { 'YYYY-MM-DD': count } - chỉ trang nào truyền vào mới hiển thị
    markedUnit = '',
    onSelect,
    onClose,
}) {
    const todayIso = useMemo(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }, []);

    const [calendarMonth, setCalendarMonth] = useState(() => {
        const now = new Date();
        return { year: now.getFullYear(), month: now.getMonth() };
    });

    useEffect(() => {
        if (visible) {
            const target = selectedDate || todayIso;
            const parts = String(target).split('-');
            if (parts.length === 3) {
                const y = parseInt(parts[0], 10);
                const m = parseInt(parts[1], 10) - 1;
                if (!isNaN(y) && !isNaN(m)) {
                    setCalendarMonth({ year: y, month: m });
                }
            }
        }
    }, [visible, selectedDate, todayIso]);

    const calendarDays = useMemo(() => {
        const { year, month } = calendarMonth;
        const firstDay = new Date(year, month, 1).getDay();
        const totalDays = new Date(year, month + 1, 0).getDate();
        const cells = [];
        for (let i = 0; i < firstDay; i++) cells.push(null);
        for (let d = 1; d <= totalDays; d++) {
            const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            cells.push({ day: d, iso });
        }
        return cells;
    }, [calendarMonth]);

    const formatVN = (isoStr) => {
        if (!isoStr) return '';
        const parts = String(isoStr).split('-');
        return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoStr;
    };

    if (!visible) return null;

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
                <View style={styles.card} onStartShouldSetResponder={() => true}>
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.subHeader}>LỊCH CHỌN NGÀY</Text>
                            <Text style={styles.mainHeader}>
                                Tháng {calendarMonth.month + 1} / {calendarMonth.year}
                            </Text>
                        </View>
                        <View style={styles.navGroup}>
                            <TouchableOpacity
                                style={styles.navBtn}
                                onPress={() =>
                                    setCalendarMonth((prev) =>
                                        prev.month === 0
                                            ? { year: prev.year - 1, month: 11 }
                                            : { year: prev.year, month: prev.month - 1 }
                                    )
                                }
                            >
                                <Ionicons name="chevron-back" size={18} color="#0f172a" />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.navBtn}
                                onPress={() =>
                                    setCalendarMonth((prev) =>
                                        prev.month === 11
                                            ? { year: prev.year + 1, month: 0 }
                                            : { year: prev.year, month: prev.month + 1 }
                                    )
                                }
                            >
                                <Ionicons name="chevron-forward" size={18} color="#0f172a" />
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.navBtn} onPress={onClose}>
                                <Ionicons name="close" size={18} color="#0f172a" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Weekday headers */}
                    <View style={styles.weekRow}>
                        {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map((w) => (
                            <Text key={w} style={[styles.weekText, w === 'CN' && { color: '#dc2626' }]}>
                                {w}
                            </Text>
                        ))}
                    </View>

                    {/* Days grid */}
                    <View style={styles.daysGrid}>
                        {calendarDays.map((cell, idx) => {
                            if (!cell) {
                                return <View key={`empty-${idx}`} style={styles.dayCell} />;
                            }
                            const isSel = cell.iso === selectedDate;
                            const isToday = cell.iso === todayIso;
                            const markCount = markedDates ? Number(markedDates[cell.iso] || 0) : 0;
                            return (
                                <TouchableOpacity
                                    key={cell.iso}
                                    style={styles.dayCell}
                                    onPress={() => {
                                        onSelect(cell.iso);
                                        onClose();
                                    }}
                                    activeOpacity={0.75}
                                >
                                    <View
                                        style={[
                                            styles.dayPill,
                                            markCount > 0 && !isSel && !isToday && styles.dayPillHasMark,
                                            isToday && !isSel && styles.dayPillToday,
                                            isSel && styles.dayPillSelected,
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.dayText,
                                                isToday && !isSel && styles.dayTextToday,
                                                isSel && styles.dayTextSelected,
                                            ]}
                                        >
                                            {cell.day}
                                        </Text>
                                        {markCount > 0 && (
                                            <View style={[styles.markBadge, isSel && styles.markBadgeSelected]}>
                                                <Text style={[styles.markBadgeText, isSel && styles.markBadgeTextSelected]}>
                                                    {markCount > 99 ? '99+' : markCount}
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    {markedDates && (
                        <View style={styles.legendRow}>
                            <View style={styles.legendBadge}>
                                <Text style={styles.legendBadgeText}>n</Text>
                            </View>
                            <Text style={styles.legendText}>Số {markedUnit || 'mục'} trong ngày</Text>
                        </View>
                    )}

                    {/* Quick actions */}
                    <View style={styles.footerRow}>
                        {allowAll && (
                            <TouchableOpacity
                                style={[styles.footerBtn, !selectedDate && styles.footerBtnActive]}
                                onPress={() => {
                                    onSelect('');
                                    onClose();
                                }}
                                activeOpacity={0.8}
                            >
                                <Text style={[styles.footerBtnText, !selectedDate && styles.footerBtnTextActive]}>
                                    {allLabel}
                                </Text>
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity
                            style={[styles.footerBtn, styles.todayBtn]}
                            onPress={() => {
                                onSelect(todayIso);
                                onClose();
                            }}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.todayBtnText}>Hôm nay ({formatVN(todayIso)})</Text>
                        </TouchableOpacity>
                    </View>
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
        maxWidth: 400,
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
    navGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    navBtn: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: '#f1f5f9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    weekRow: {
        flexDirection: 'row',
        marginTop: 14,
        marginBottom: 6,
    },
    weekText: {
        flex: 1,
        textAlign: 'center',
        fontSize: 11,
        fontWeight: '800',
        color: '#64748b',
    },
    daysGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    dayCell: {
        width: '14.28%',
        height: 46,
        alignItems: 'center',
        justifyContent: 'center',
        marginVertical: 2,
    },
    dayPill: {
        width: 36,
        height: 36,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    dayPillHasMark: {
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    dayPillToday: {
        backgroundColor: '#ecfdf5',
        borderWidth: 1.5,
        borderColor: '#006b2c',
    },
    dayPillSelected: {
        backgroundColor: '#006b2c',
    },
    markBadge: {
        position: 'absolute',
        top: -5,
        right: -5,
        minWidth: 17,
        height: 17,
        paddingHorizontal: 3,
        borderRadius: 9,
        backgroundColor: '#ef4444',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#ffffff',
        shadowColor: '#ef4444',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.3,
        shadowRadius: 2,
        elevation: 3,
    },
    markBadgeSelected: {
        backgroundColor: '#ef4444',
        borderColor: '#ffffff',
    },
    markBadgeText: {
        fontSize: 9,
        fontWeight: '800',
        color: '#ffffff',
        lineHeight: 11,
    },
    markBadgeTextSelected: {
        color: '#ffffff',
    },
    legendRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 10,
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: '#f1f5f9',
    },
    legendBadge: {
        minWidth: 17,
        height: 17,
        paddingHorizontal: 4,
        borderRadius: 9,
        backgroundColor: '#ef4444',
        alignItems: 'center',
        justifyContent: 'center',
    },
    legendBadgeText: {
        fontSize: 9,
        fontWeight: '800',
        color: '#ffffff',
    },
    legendText: {
        fontSize: 11,
        color: '#64748b',
        fontWeight: '600',
    },
    dayText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#0f172a',
    },
    dayTextToday: {
        color: '#006b2c',
        fontWeight: '800',
    },
    dayTextSelected: {
        color: '#ffffff',
        fontWeight: '800',
    },
    footerRow: {
        flexDirection: 'row',
        gap: 8,
        marginTop: 12,
    },
    footerBtn: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 10,
        backgroundColor: '#f8fafc',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        alignItems: 'center',
    },
    footerBtnActive: {
        backgroundColor: '#f0fdf4',
        borderColor: '#006b2c',
    },
    footerBtnText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#475569',
    },
    footerBtnTextActive: {
        color: '#006b2c',
        fontWeight: '800',
    },
    todayBtn: {
        backgroundColor: '#f0fdf4',
        borderColor: '#bbf7d0',
    },
    todayBtnText: {
        fontSize: 12,
        fontWeight: '800',
        color: '#006b2c',
    },
});
