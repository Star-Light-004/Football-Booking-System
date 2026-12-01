import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

/**
 * Runs `callback` when the screen gains focus and polls at `intervalMs`
 * only while the screen is focused and the app is in the foreground.
 */
export default function useFocusPolling(callback, intervalMs = 15000, deps = []) {
    const isFocused = useIsFocused();
    const callbackRef = useRef(callback);
    const inFlightRef = useRef(false);

    useEffect(() => {
        callbackRef.current = callback;
    }, [callback]);

    useEffect(() => {
        if (!isFocused) return;

        let cancelled = false;
        const runSafe = async () => {
            if (cancelled || inFlightRef.current) return;
            inFlightRef.current = true;
            try {
                await callbackRef.current?.();
            } finally {
                inFlightRef.current = false;
            }
        };

        runSafe();

        const timer = setInterval(() => {
            if (AppState.currentState === 'active') {
                runSafe();
            }
        }, intervalMs);

        const appStateSub = AppState.addEventListener('change', (nextState) => {
            if (nextState === 'active') {
                runSafe();
            }
        });

        return () => {
            cancelled = true;
            clearInterval(timer);
            appStateSub?.remove?.();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isFocused, intervalMs, ...deps]);
}
