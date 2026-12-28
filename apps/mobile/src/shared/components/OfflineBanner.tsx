/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOnline } from '@/shared/hooks/useOnline';
import { colors, spacing } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

/**
 * 通信が切れているあいだ、画面の上に「オフラインです」と出すコンポーネントです。
 * つながったら消します（#41）。
 * アプリのルートに置きます。
 *
 * @returns 描画する要素
 */
export function OfflineBanner() {
  const online = useOnline();
  const insets = useSafeAreaInsets();
  if (online) return null;
  return (
    <View
      style={[styles.banner, { paddingTop: insets.top + spacing.xs }]}
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      pointerEvents="none"
    >
      <Icon name="cloud" size={18} color={colors.textOnPrimary} />
      <AppText size="sm" weight="bold" color={colors.textOnPrimary}>
        オフラインです。つながると、操作できるようになります。
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.toast,
  },
});
