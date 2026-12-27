/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/shared/theme';

import { AppText } from './AppText';
import { IconButton } from './IconButton';

type ScreenHeaderProps = {
  title: string;
  /** 指定すると左端に「戻る」を表示する */
  onBack?: () => void;
  /** 右端に置くボタン */
  right?: ReactNode;
};

/**
 * 画面名を中央に置くヘッダー（戻る・画面名・右端のボタン）のコンポーネントです。
 *
 * @param props - 画面名・戻るときの処理・右端の要素
 * @returns 描画する要素
 */
export function ScreenHeader({ title, onBack, right }: ScreenHeaderProps) {
  return (
    <View style={styles.header}>
      {/* 画面名を中央に置くため、左右に同じ幅の枠を取る */}
      <View style={[styles.side, styles.left]}>
        {onBack && <IconButton icon="back" label="戻る" onPress={onBack} />}
      </View>
      <AppText size="lg" weight="bold" align="center" accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </AppText>
      <View style={[styles.side, styles.right]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 49,
    marginBottom: spacing.xs,
  },
  side: {
    width: 44,
    flexDirection: 'row',
  },
  left: {
    justifyContent: 'flex-start',
  },
  right: {
    justifyContent: 'flex-end',
  },
  title: {
    flex: 1,
  },
});
