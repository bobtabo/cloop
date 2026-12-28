/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';
import { Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import type { CategoryFilter, ItemCategory } from '@/features/closet';
import { AppText, Icon, Panel, Photo } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

type WardrobeEntry = {
  category: ItemCategory;
  image: ImageSourcePropType;
  count: number;
};

type WardrobePanelProps = {
  wardrobe: WardrobeEntry[];
  onSelect: (category: CategoryFilter) => void;
};

/**
 * カテゴリーごとのアイテム数のコンポーネントです。
 * タップすると、クローゼットをそのカテゴリーで開きます。
 *
 * @param props - カテゴリーごとのアイテム数・選んだときの処理
 * @returns 描画する要素
 */
export function WardrobePanel({ wardrobe, onSelect }: WardrobePanelProps) {
  return (
    <Panel title="マイワードローブ" icon="shirt">
      <View style={styles.grid}>
        {wardrobe.map((entry) => (
          <Pressable
            key={entry.category}
            onPress={() => onSelect(entry.category)}
            accessibilityRole="link"
            accessibilityLabel={`${Category.label(entry.category)} ${entry.count}点`}
            style={styles.tile}
          >
            <Photo source={entry.image} style={styles.photo} />
            <AppText size="sm" weight="bold">
              {Category.label(entry.category)}
            </AppText>
            <AppText size="xl" weight="bold">
              {String(entry.count)}
            </AppText>
          </Pressable>
        ))}
        <Pressable onPress={() => onSelect('all')} accessibilityRole="link" style={[styles.tile, styles.all]}>
          <AppText size="sm" weight="bold" align="center">
            すべて見る
          </AppText>
          <Icon name="right" size={16} />
        </Pressable>
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    gap: 5,
    marginVertical: 5,
  },
  tile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.wardrobeTile,
  },
  all: {
    backgroundColor: colors.surfaceMuted,
  },
  photo: {
    width: 53,
    aspectRatio: 1,
    borderRadius: radius.sm,
  },
});
