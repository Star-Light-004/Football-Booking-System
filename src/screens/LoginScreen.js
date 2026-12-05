import React, { useState, useContext } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../context/AuthContext';

export default function LoginScreen() {
    const { login } = useContext(AuthContext);
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const handleLogin = async () => {
        setErrorMessage('');

        if (!identifier.trim() || !password) {
            setErrorMessage('Vui lòng nhập email hoặc số điện thoại và mật khẩu.');
            return;
        }

        setLoading(true);
        try {
            await login(identifier.trim(), password);
        } catch (error) {
            const isTimeout = error.code === 'ECONNABORTED' || String(error.message || '').toLowerCase().includes('timeout');
            const isNetwork = !error.response && String(error.message || '').toLowerCase().includes('network');
            const message = isTimeout
                ? 'Máy chủ Render đang khởi động hoặc phản hồi quá lâu (timeout). Vui lòng thử lại sau vài giây.'
                : isNetwork
                    ? 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng Wi-Fi/4G.'
                    : error.response?.data?.error
                        || error.response?.data?.message
                        || error.message
                        || 'Tài khoản hoặc mật khẩu không chính xác.';
            setErrorMessage(message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Deep Emerald Brand Hero (Đồng bộ AdminDashboard & StaffOperations) */}
                    <View style={styles.heroSection}>
                        <View style={styles.heroDecorCircle1} />
                        <View style={styles.heroDecorCircle2} />

                        <View style={styles.logoBox}>
                            <Ionicons name="football" size={32} color="#ffffff" />
                        </View>
                        <Text style={styles.brandTitle}>Sân Bóng Hải Châu</Text>
                        <Text style={styles.brandSubtitle}>Hệ thống Quản trị & Điều hành Cụm sân</Text>
                    </View>

                    {/* Form Card */}
                    <View style={styles.formContainer}>
                        <View style={styles.formCard}>
                            <Text style={styles.formTitle}>Đăng nhập</Text>
                            <Text style={styles.formDesc}>
                                Dành cho Quản trị viên, Chủ sân & Nhân viên vận hành
                            </Text>

                            {errorMessage ? (
                                <View style={styles.errorAlert}>
                                    <Ionicons name="alert-circle" size={18} color="#b91c1c" style={{ marginRight: 8 }} />
                                    <Text style={styles.errorAlertText}>{errorMessage}</Text>
                                </View>
                            ) : null}

                            {/* Identifier */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Email hoặc Số điện thoại</Text>
                                <View style={styles.inputWrapper}>
                                    <Ionicons name="person-outline" size={18} color="#64748b" style={styles.inputIcon} />
                                    <TextInput
                                        style={styles.inputField}
                                        placeholder="Nhập email hoặc SĐT quản lý"
                                        placeholderTextColor="#94a3b8"
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                        autoCorrect={false}
                                        returnKeyType="next"
                                        value={identifier}
                                        onChangeText={setIdentifier}
                                    />
                                </View>
                            </View>

                            {/* Password */}
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>Mật khẩu</Text>
                                <View style={styles.inputWrapper}>
                                    <Ionicons name="lock-closed-outline" size={18} color="#64748b" style={styles.inputIcon} />
                                    <TextInput
                                        style={[styles.inputField, { paddingRight: 36 }]}
                                        placeholder="Nhập mật khẩu"
                                        placeholderTextColor="#94a3b8"
                                        secureTextEntry={!showPassword}
                                        returnKeyType="done"
                                        onSubmitEditing={handleLogin}
                                        value={password}
                                        onChangeText={setPassword}
                                    />
                                    <TouchableOpacity
                                        style={styles.eyeBtn}
                                        onPress={() => setShowPassword(!showPassword)}
                                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                    >
                                        <Ionicons
                                            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                            size={19}
                                            color="#64748b"
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            {/* Submit Button */}
                            <TouchableOpacity
                                style={[styles.submitBtn, loading && { opacity: 0.75 }]}
                                onPress={handleLogin}
                                disabled={loading}
                                activeOpacity={0.85}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#ffffff" />
                                ) : (
                                    <>
                                        <Text style={styles.submitBtnText}>Đăng nhập</Text>
                                        <Ionicons name="arrow-forward" size={18} color="#ffffff" style={{ marginLeft: 8 }} />
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>

                        <View style={styles.footerRow}>
                            <Ionicons name="location-outline" size={14} color="#64748b" />
                            <Text style={styles.footerText}>Cụm Sân Bóng Hải Châu • Đà Nẵng</Text>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#064e3b',
    },
    scrollContent: {
        flexGrow: 1,
        backgroundColor: '#f8fafc',
    },
    heroSection: {
        backgroundColor: '#064e3b',
        paddingTop: 36,
        paddingBottom: 56,
        paddingHorizontal: 24,
        alignItems: 'center',
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
        overflow: 'hidden',
        position: 'relative',
    },
    heroDecorCircle1: {
        position: 'absolute',
        width: 180,
        height: 180,
        borderRadius: 90,
        backgroundColor: 'rgba(16, 185, 129, 0.14)',
        top: -50,
        right: -40,
    },
    heroDecorCircle2: {
        position: 'absolute',
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        bottom: -40,
        left: -30,
    },
    logoBox: {
        width: 66,
        height: 66,
        borderRadius: 20,
        backgroundColor: '#006b2c',
        borderWidth: 2,
        borderColor: 'rgba(167, 243, 208, 0.35)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 14,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 6,
    },
    brandTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#ffffff',
        letterSpacing: -0.3,
        marginBottom: 4,
    },
    brandSubtitle: {
        fontSize: 13,
        color: '#a7f3d0',
        fontWeight: '500',
        textAlign: 'center',
    },
    formContainer: {
        flex: 1,
        paddingHorizontal: 18,
        marginTop: -28,
        paddingBottom: 28,
        justifyContent: 'space-between',
    },
    formCard: {
        backgroundColor: '#ffffff',
        borderRadius: 20,
        padding: 20,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 5,
    },
    formTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0f172a',
        marginBottom: 4,
    },
    formDesc: {
        fontSize: 12.5,
        color: '#64748b',
        marginBottom: 18,
        lineHeight: 18,
    },
    errorAlert: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fef2f2',
        borderWidth: 1,
        borderColor: '#fecaca',
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginBottom: 14,
    },
    errorAlertText: {
        fontSize: 12.5,
        color: '#b91c1c',
        flex: 1,
        fontWeight: '600',
        lineHeight: 18,
    },
    inputGroup: {
        marginBottom: 14,
    },
    inputLabel: {
        fontSize: 12.5,
        fontWeight: '700',
        color: '#334155',
        marginBottom: 6,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8fafc',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#cbd5e1',
        paddingHorizontal: 12,
        height: 48,
    },
    inputIcon: {
        marginRight: 10,
    },
    inputField: {
        flex: 1,
        fontSize: 14,
        color: '#0f172a',
        padding: 0,
    },
    eyeBtn: {
        padding: 6,
    },
    submitBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#006b2c',
        borderRadius: 12,
        height: 48,
        marginTop: 8,
        shadowColor: '#006b2c',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 4,
    },
    submitBtnText: {
        color: '#ffffff',
        fontSize: 15,
        fontWeight: '700',
    },
    footerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        marginTop: 24,
    },
    footerText: {
        fontSize: 12,
        color: '#64748b',
        fontWeight: '500',
    },
});
