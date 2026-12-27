/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';
import type { ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import type { Item } from '@/features/closet/types';
import { AppText, Dialog, Icon, Photo } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

type ItemPickerDialogProps = {
  visible: boolean;
  title: string;
  items: Item[];
  isSelected: (id: string) => boolean;
  onToggle: (id: string) => void;
  onClose: () => void;
  /** 指定すると下部に実行ボタンを表示する（未指定なら選ぶとすぐ反映する） */
  submit?: ComponentProps<typeof Dialog>['submit'];
};

/**
 * アイテムを選ぶダイアログ（複数選択）のコンポーネントです。
 *
 * @param props - 開いているか・見出し・アイテム・選択の判定と切り替え・閉じるときの処理・確定の操作
 * @returns 描画する要素
 */
export function ItemPickerDialog({
  visible,
  title,
  items,
  isSelected,
  onToggle,
  onClose,
  submit,
}: ItemPickerDialogProps) {
  return (
    <Dialog visible={visible} title={title} onClose={onClose} submit={submit}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.list}>
        {items.length === 0 && (
          <AppText size="sm" color={colors.textMuted}>
            選べるアイテムがありません。
          </AppText>
        )}
        {items.map((item) => {
          const selected = isSelected(item.id);
          return (
            <Pressable
              key={item.id}
              onPress={() => onToggle(item.id)}
              accessibilityRole="checkbox"
              accessibilityLabel={`${item.name}、${Category.label(item.category)}`}
              accessibilityState={{ checked: selected }}
              style={[styles.row, selected && styles.selected]}
            >
              <Photo source={item.image} fit="contain" style={styles.photo} />
              <AppText size="md" weight={selected ? 'bold' : 'regular'} style={styles.name}>
                {item.name}
              </AppText>
              {selected && <Icon name="check" size={20} color={colors.primary} strokeWidth={2.4} />}
            </Pressable>
          );
        })}
      </ScrollView>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 400,
  },
  list: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
  },
  selected: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  photo: {
    width: 40,
    height: 40,
    borderRadius: radius.sm / 2,
  },
  name: {
    flex: 1,
  },
});
