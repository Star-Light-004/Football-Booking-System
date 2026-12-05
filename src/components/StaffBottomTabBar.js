import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

/**
 * Unified Bottom Tab Bar for all staff roles (cleaner, maintenance, service_staff, receptionist, cashier).
 * Styled identically to AdminBottomNav so every role shares the same clean, unclipped bottom bar.
 */
export default function StaffBottomTabBar({ state, descriptors, navigation, iconMap = {} }) {
    const insets = useSafeAreaInsets();
    const bottomPad = Platform.OS === 'web' ? 8 : Math.max(insets.bottom, 8);

    return (
        <View style={[styles.container, { paddingBottom: bottomPad }]}>
            <View style={styles.bar}>
                {state.routes.map((route, index) => {
                    const { options } = descriptors[route.key];
                    const label =
                        options.tabBarLabel !== undefined
                            ? options.tabBarLabel
                            : options.title !== undefined
                                ? options.title
                                : route.name;

                    const isFocused = state.index === index;
                    const icons = iconMap[route.name] || { active: 'ellipse', inactive: 'ellipse-outline' };

                    const onPress = () => {
                        const event = navigation.emit({
                            type: 'tabPress',
                            target: route.key,
                            canPreventDefault: true,
                        });
                        if (!isFocused && !event.defaultPrevented) {
                            navigation.navigate(route.name);
                        }
                    };

                    return (
                        <TouchableOpacity
                            key={route.key}
                            accessibilityRole="button"
                            accessibilityState={isFocused ? { selected: true } : {}}
                            onPress={onPress}
                            activeOpacity={0.7}
                            style={styles.item}
                        >
                            <View style={[styles.iconWrap, isFocused && styles.iconWrapActive]}>
                                <Ionicons
                                    name={isFocused ? icons.active : icons.inactive}
                                    size={20}
                                    color={isFocused ? '#006b2c' : '#64748b'}
                                />
                            </View>
                            <Text
                                style={[styles.label, isFocused && styles.labelActive]}
                                numberOfLines={1}
                            >
                                {label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#ffffff',
        borderTopWidth: 1,
        borderTopColor: '#f1f5f9',
        elevation: 16,
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.07,
        shadowRadius: 12,
    },
    bar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        paddingTop: 8,
        paddingHorizontal: 8,
        maxWidth: 768,
        width: '100%',
        alignSelf: 'center',
    },
    item: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 2,
    },
    iconWrap: {
        width: 44,
        height: 30,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconWrapActive: {
        backgroundColor: '#dcfce7',
    },
    label: {
        fontSize: 11,
        lineHeight: 15,
        fontWeight: '600',
        color: '#64748b',
        marginTop: 3,
        letterSpacing: -0.2,
    },
    labelActive: {
        color: '#006b2c',
        fontWeight: '800',
    },
});
