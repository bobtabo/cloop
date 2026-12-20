import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, shadow, spacing } from '@/shared/theme';

import { AppText } from './AppText';

const TOAST_DURATION_MS = 2800;

type ToastContextValue = {
  showToast: (message: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

/** 操作結果を画面下部に短時間表示する。アプリのルートに置く。 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const showToast = useCallback((next: string) => {
    clearTimeout(timer.current);
    setMessage(next);
    timer.current = setTimeout(() => setMessage(null), TOAST_DURATION_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {message && (
        <View style={styles.container} pointerEvents="none">
          <View style={styles.toast} accessibilityLiveRegion="polite" accessibilityRole="alert">
            <AppText size="sm" color={colors.textOnPrimary}>
              {message}
            </AppText>
          </View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast は ToastProvider の中で使う');
  return context;
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: 100,
    alignItems: 'center',
  },
  toast: {
    backgroundColor: colors.toast,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 17,
    ...shadow.card,
  },
});
