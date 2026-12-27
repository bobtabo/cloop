/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/shared/theme';

import { IconButton } from './IconButton';

type ToolbarProps = {
  /** 指定すると左端に「戻る」を表示する */
  onBack?: () => void;
  /** 右端に置くボタン */
  right?: ReactNode;
};

/**
 * 画面上部のボタン列（戻る・メニュー・追加・通知）のコンポーネントです。
 *
 * @param props - 戻るときの処理・右端の要素
 * @returns 描画する要素
 */
export function Toolbar({ onBack, right }: ToolbarProps) {
  return (
    <View style={[styles.toolbar, !onBack && styles.end]}>
      {onBack && <IconButton icon="back" label="戻る" onPress={onBack} />}
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 49,
    marginBottom: spacing.sm,
  },
  end: {
    justifyContent: 'flex-end',
  },
});
