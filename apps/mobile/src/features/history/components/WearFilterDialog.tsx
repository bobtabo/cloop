/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Feeling, Scene } from '@cloop/shared';
import { StyleSheet, View } from 'react-native';

import { AppText, Dialog, ToggleChip } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

import type { WearFilter } from '../hooks/useWearHistory';

/**
 * 絞り込みの選択肢の表示名を返します（着用シーン・体感評価は、区分値のコードを表示名にします）。
 *
 * @param value - 選択肢の値
 * @returns 表示名
 */
const filterLabel = (value: string) =>
  Scene.is(value) ? Scene.label(value) : Feeling.is(value) ? Feeling.label(value) : value;

type WearFilterDialogProps = {
  visible: boolean;
  filter: WearFilter;
  options: { periods: readonly string[]; scenes: readonly string[]; feelings: readonly string[] };
  onChange: <K extends keyof WearFilter>(key: K, value: WearFilter[K]) => void;
  onReset: () => void;
  onClose: () => void;
};

/**
 * 着用履歴の絞り込み（期間・着用シーン・体感評価）のダイアログのコンポーネントです。選ぶとすぐ一覧に反映します。
 *
 * @param props - 開いているか・絞り込み・選択肢・変更・解除・閉じるときの処理
 * @returns 描画する要素
 */
export function WearFilterDialog({ visible, filter, options, onChange, onReset, onClose }: WearFilterDialogProps) {
  const groups = [
    { key: 'period', label: '期間', values: options.periods },
    { key: 'scene', label: '着用シーン', values: options.scenes },
    { key: 'feeling', label: '体感評価', values: options.feelings },
  ] as const;

  return (
    <Dialog visible={visible} title="絞り込み" onClose={onClose} submit={{ label: '条件をクリア', onPress: onReset }}>
      <View style={styles.groups}>
        {groups.map((group) => (
          <View key={group.key} style={styles.group}>
            <AppText size="sm" weight="bold" color={colors.textMuted}>
              {group.label}
            </AppText>
            <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={group.label}>
              {group.values.map((value) => (
                <ToggleChip
                  key={value}
                  label={filterLabel(value)}
                  role="radio"
                  selected={filter[group.key] === value}
                  // 選択肢は WearFilter の各項目の値の一覧から作っている
                  onPress={() => onChange(group.key, value as WearFilter[typeof group.key])}
                  style={styles.chip}
                />
              ))}
            </View>
          </View>
        ))}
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
