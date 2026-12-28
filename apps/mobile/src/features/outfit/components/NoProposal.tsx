/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StyleSheet, View } from 'react-native';

import { AppText, PillButton, Screen, ScreenHeader } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

/**
 * 提案を出せないとき（提案結果がない・条件に合うアイテムがない）の画面のコンポーネントです。
 *
 * @param props - 提案結果がないか・戻る処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function NoProposal({ missing, onBack }: { missing: boolean; onBack: () => void }) {
  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="コーディネート提案" onBack={onBack} />
      {missing ? (
        <AppText size="sm" align="center" style={styles.missing}>
          提案結果がありません。
        </AppText>
      ) : (
        <View style={styles.empty}>
          <AppText size="md" weight="bold" align="center">
            条件に合うアイテムが見つかりませんでした
          </AppText>
          <AppText size="sm" align="center" color={colors.textMuted}>
            避けたいアイテムを減らすか、クローゼットにアイテムを登録してから、もう一度お試しください。
          </AppText>
          <PillButton label="条件を変更する" variant="primary" onPress={onBack} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  missing: {
    marginTop: spacing.xl,
  },
  empty: {
    gap: spacing.md,
    paddingVertical: 25,
  },
});
