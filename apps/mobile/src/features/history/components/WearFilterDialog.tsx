/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Scene } from '@cloop/shared';
import { StyleSheet, View } from 'react-native';

import { AppText, Dialog, PillButton, ToggleChip } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

import type { WearHistory } from '../hooks/useWearHistory';

/**
 * 着用履歴の絞り込みのダイアログのコンポーネントです。
 * 期間・着用シーン（複数）・着用したアイテムで絞り込み、選ぶとすぐ一覧に反映します。
 *
 * @param props - 着用履歴一覧の状態と操作
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function WearFilterDialog({ history }: { history: WearHistory }) {
  const { filter } = history;
  const itemNames = filter.items.map((item) => item.name).join('、');

  return (
    <Dialog
      visible={history.dialog === 'filter'}
      title="絞り込み"
      onClose={history.closeDialog}
      submit={{ label: '条件をクリア', onPress: history.resetFilter, disabled: !history.isFiltered }}
    >
      <View style={styles.groups}>
        <View style={styles.group}>
          <AppText size="sm" weight="bold" color={colors.textMuted}>
            期間
          </AppText>
          <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="期間">
            {history.periods.map((period) => (
              <ToggleChip
                key={period}
                label={period}
                role="radio"
                selected={filter.period === period}
                onPress={() => history.setPeriod(period)}
                style={styles.chip}
              />
            ))}
          </View>
        </View>
        <View style={styles.group}>
          <AppText size="sm" weight="bold" color={colors.textMuted}>
            着用シーン（複数選べます）
          </AppText>
          <View style={styles.chips} accessibilityLabel="着用シーン">
            {history.scenes.map((scene) => (
              <ToggleChip
                key={scene}
                label={Scene.label(scene)}
                selected={filter.scenes.includes(scene)}
                onPress={() => history.toggleScene(scene)}
                style={styles.chip}
              />
            ))}
          </View>
        </View>
        <View style={styles.group}>
          <AppText size="sm" weight="bold" color={colors.textMuted}>
            着用したアイテム
          </AppText>
          <AppText size="sm">{itemNames || '指定しない'}</AppText>
          <PillButton
            label={filter.items.length > 0 ? `アイテムを選ぶ（${filter.items.length}件）` : 'アイテムを選ぶ'}
            icon="closet"
            onPress={history.openItemPicker}
          />
        </View>
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  groups: {
    gap: spacing.md,
  },
  group: {
    gap: spacing.xs,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.md,
  },
});
