/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius } from '@/shared/theme';

import { Gradient } from './Gradient';

type WarmSurfaceProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * 暖色のグラデーションの面（天気の補足、ショートカット、空状態の案内）のコンポーネントです。
 *
 * @param props - 中身
 * @returns 描画する要素
 */
export function WarmSurface({ children, style }: WarmSurfaceProps) {
  return (
    <View style={[styles.surface, style]}>
      <Gradient
        stops={[
          { offset: 0, color: colors.warmStart },
          { offset: 1, color: colors.warmEnd },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.warmBorder,
    borderRadius: radius.lg,
  },
});
