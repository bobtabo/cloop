/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';
import { StyleSheet, View } from 'react-native';

import { AppText, ItemCollage } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import type { SuggestedItem } from '../types';

/**
 * 提案した服装（コラージュとアイテムの一覧）のコンポーネントです。
 *
 * @param props - 着用するアイテム
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function OutfitSummary({ items }: { items: readonly SuggestedItem[] }) {
  return (
    <View style={styles.summary}>
      <ItemCollage items={items} style={styles.collage} />
      <View style={styles.items} accessibilityRole="list">
        {items.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <AppText size="xs" color={colors.textMuted} style={styles.category}>
              {Category.label(item.category)}
            </AppText>
            <AppText size="sm" weight="bold" style={styles.itemName}>
              {item.name}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  collage: {
    width: 150,
    height: 170,
    borderRadius: radius.xl,
  },
  items: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.xs,
  },
  itemRow: {
    gap: 0,
  },
  category: {
    lineHeight: 16,
  },
  itemName: {
    lineHeight: 20,
  },
});
