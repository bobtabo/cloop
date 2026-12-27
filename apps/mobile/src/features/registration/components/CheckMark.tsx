/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StyleSheet, View } from 'react-native';

import { Icon } from '@/shared/components';
import { colors, radius } from '@/shared/theme';

type CheckMarkProps = {
  checked: boolean;
  size?: number;
};

/**
 * チェックボックスの見た目のコンポーネントです（読み上げは親の Pressable で扱います）。
 *
 * @param props - チェックしているか・大きさ
 * @returns 描画する要素
 */
export function CheckMark({ checked, size = 24 }: CheckMarkProps) {
  return (
    <View
      style={[styles.box, { width: size, height: size }, checked && styles.checked]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {checked && <Icon name="check" size={size - 6} color={colors.textOnPrimary} strokeWidth={2.6} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm / 2 + 2,
    borderWidth: 1.5,
    borderColor: colors.borderControl,
    backgroundColor: colors.inputBackground,
  },
  checked: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
});
