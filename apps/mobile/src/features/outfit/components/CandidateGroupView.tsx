/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, IconButton, Photo } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import type { CandidateGroup, SuggestedItem } from '../types';

type CandidateGroupViewProps = {
  group: CandidateGroup;
  /** いまの組み合わせに入っているか */
  isInOutfit: (itemId: number) => boolean;
  onToggle: (item: SuggestedItem) => void;
  /** このカテゴリーの候補を出し直す */
  onReshuffle: () => void;
};

/**
 * 1 つのカテゴリーのアイテム候補のコンポーネントです。
 * 候補を選ぶと組み合わせのアイテムを入れ替え、カテゴリーの候補を出し直せます。
 *
 * @param props - 候補・組み合わせに入っているか・選ぶ処理・出し直す処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function CandidateGroupView({ group, isInOutfit, onToggle, onReshuffle }: CandidateGroupViewProps) {
  return (
    <View style={styles.group}>
      <View style={styles.groupHeading}>
        <AppText size="md" weight="extrabold">
          {Category.label(group.category)}
        </AppText>
        <IconButton
          icon="refresh"
          label={`${Category.label(group.category)}の候補を出し直す`}
          size={20}
          onPress={onReshuffle}
        />
      </View>
      <View style={styles.row}>
        {group.items.map((item) => {
          const selected = isInOutfit(item.id);
          return (
            <Pressable
              key={item.id}
              onPress={() => onToggle(item)}
              accessibilityRole="checkbox"
              accessibilityLabel={`${Category.label(group.category)}：${item.name}`}
              accessibilityState={{ checked: selected }}
              style={styles.cell}
            >
              <View style={[styles.frame, selected && styles.selected]}>
                <Photo
                  source={item.image_url ? { uri: item.image_url } : undefined}
                  fit="contain"
                  style={styles.photo}
                />
                {selected && (
                  <View style={styles.check}>
                    <Icon name="check" size={14} color={colors.textOnPrimary} strokeWidth={3} />
                  </View>
                )}
              </View>
              <AppText size="xs" align="center" numberOfLines={1} weight={selected ? 'bold' : 'regular'}>
                {item.name}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** 1 行に並べる候補の数 */
const COLUMNS = 3;

const styles = StyleSheet.create({
  group: {
    paddingVertical: spacing.xs,
  },
  groupHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    // 候補が 1 行に収まらないときは、次の行へ折り返す
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  cell: {
    width: `${100 / COLUMNS - 3}%`,
    gap: spacing.xxs,
  },
  frame: {
    borderRadius: radius.md,
    borderWidth: 2.5,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  selected: {
    borderColor: colors.primary,
  },
  photo: {
    aspectRatio: 1,
  },
  check: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
});
