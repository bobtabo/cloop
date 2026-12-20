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

/** 画面上部のボタン列（戻る・メニュー・追加・通知）。 */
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
