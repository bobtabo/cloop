/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText, Dialog, ErrorState, Icon, Photo, PillButton } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useCloset } from '../hooks/useCloset';
import type { ItemSummary, PickedItem } from '../types';

type ItemPickerDialogProps = {
  visible: boolean;
  title: string;
  selected: readonly PickedItem[];
  /** 選べる数の上限 */
  max: number;
  /** 選べないアイテム（着用したい・避けたいの、もう一方で選んだもの） */
  excluded?: readonly PickedItem[];
  onToggle: (item: PickedItem) => void;
  onClose: () => void;
};

/**
 * クローゼットのアイテムを選ぶダイアログ（複数選択）のコンポーネントです。
 * キーワードで絞り込め、続きも読み込めます。
 *
 * @param props - 開いているか・見出し・選んだもの・上限・選べないもの・切り替えと閉じる処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ItemPickerDialog(props: ItemPickerDialogProps) {
  return (
    <Dialog
      visible={props.visible}
      title={props.title}
      onClose={props.onClose}
      submit={{ label: '決定', onPress: props.onClose }}
    >
      {/* 閉じているあいだは、クローゼットを読み込まない */}
      {props.visible && <PickerBody {...props} />}
    </Dialog>
  );
}

/**
 * ダイアログの中身（検索欄・アイテムの一覧）のコンポーネントです。
 *
 * @param props - 選んだもの・上限・選べないもの・切り替えの処理
 * @returns 描画する要素
 */
function PickerBody({ selected, max, excluded = [], onToggle }: ItemPickerDialogProps) {
  const closet = useCloset();
  const { state } = closet;
  const full = selected.length >= max;
  return (
    <View style={styles.body}>
      <View style={styles.search}>
        <Icon name="search" size={20} />
        <TextInput
          value={closet.filter.keyword}
          onChangeText={closet.setKeyword}
          placeholder="キーワードで絞り込む"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="キーワードで絞り込む"
          returnKeyType="search"
          style={styles.searchInput}
        />
      </View>
      <AppText size="sm" color={colors.textMuted}>{`${selected.length} / ${max} 件を選んでいます。`}</AppText>
      {state.type === 'loading' && (
        <ActivityIndicator color={colors.primary} accessibilityLabel="アイテムを読み込み中" />
      )}
      {state.type === 'error' && <ErrorState message="アイテムを読み込めませんでした。" onRetry={closet.reload} />}
      {state.type === 'loaded' && (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
          {state.items.length === 0 && (
            <AppText size="sm" align="center" color={colors.textMuted}>
              アイテムがありません。
            </AppText>
          )}
          {state.items.map((item) => {
            const checked = selected.some((value) => value.id === item.id);
            const blocked = excluded.some((value) => value.id === item.id);
            return (
              <PickerRow
                key={item.id}
                item={item}
                checked={checked}
                blocked={blocked}
                disabled={blocked || (!checked && full)}
                onPress={() => onToggle(toPicked(item))}
              />
            );
          })}
          {closet.moreError && (
            <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert">
              続きを読み込めませんでした。もう一度お試しください。
            </AppText>
          )}
          {state.nextCursor && (
            <PillButton label="さらに読み込む" busy={closet.loadingMore} onPress={() => void closet.loadMore()} />
          )}
        </ScrollView>
      )}
    </View>
  );
}

type PickerRowProps = {
  item: ItemSummary;
  checked: boolean;
  blocked: boolean;
  disabled: boolean;
  onPress: () => void;
};

/**
 * 選べるアイテムの 1 行のコンポーネントです。
 *
 * @param props - アイテム・選んだか・もう一方で選んだか・押せないか・押したときの処理
 * @returns 描画する要素
 */
function PickerRow({ item, checked, blocked, disabled, onPress }: PickerRowProps) {
  const source = useMemo(() => (item.image_url ? { uri: item.image_url } : undefined), [item.image_url]);
  const note = blocked ? '（もう一方で選んでいます）' : '';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityLabel={`${item.name}、${Category.label(item.category)}${note}`}
      accessibilityState={{ checked, disabled }}
      style={[styles.row, checked && styles.selected, disabled && styles.disabled]}
    >
      <Photo source={source} fit="contain" style={styles.photo} />
      <View style={styles.name}>
        <AppText size="md" weight={checked ? 'bold' : 'regular'}>
          {item.name}
        </AppText>
        <AppText size="xs" color={colors.textMuted}>
          {Category.label(item.category)}
          {note}
        </AppText>
      </View>
      {checked && <Icon name="check" size={20} color={colors.primary} strokeWidth={2.4} />}
    </Pressable>
  );
}

/**
 * クローゼットのアイテムを、選んだアイテムにします。
 *
 * @param item - アイテム
 * @returns 選んだアイテム
 */
const toPicked = (item: ItemSummary): PickedItem => ({
  id: item.id,
  name: item.name,
  category: item.category,
  image_url: item.image_url,
});

const styles = StyleSheet.create({
  body: {
    gap: spacing.sm,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    fontSize: 16,
    color: colors.text,
  },
  scroll: {
    maxHeight: 360,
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
  disabled: {
    opacity: 0.5,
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
