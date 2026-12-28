/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describeApiError } from '@cloop/api';
import { Category } from '@cloop/shared';
import { useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import {
  AppText,
  EmptyState,
  ErrorState,
  Icon,
  IconButton,
  Photo,
  PillButton,
  Screen,
  ToggleChip,
  Toolbar,
} from '@/shared/components';
import { colors, fontFamily, fontSize, radius, shadow, spacing } from '@/shared/theme';

import { type Closet, useCloset } from '../hooks/useCloset';
import { isFiltered, type ItemSummary } from '../types';

const COLUMNS = 3;
/**
 * タイルの間隔。
 * 各タイルの左右に半分ずつ余白を取り、列幅を均等にする
 */
const GAP = 7;

/**
 * クローゼット画面（アイテム一覧）のコンポーネントです。
 * キーワード・カテゴリー・お気に入りで絞り込み、続きを読み込めます。
 *
 * @param props - 最初に絞り込むカテゴリー
 * @returns 描画する要素
 */
export function ClosetScreen({ initialCategory }: { initialCategory?: string }) {
  const closet = useCloset(initialCategory);
  const { state } = closet;
  const items = state.type === 'loaded' ? state.items : [];
  const filtered = isFiltered(closet.filter);

  return (
    <Screen scroll={false}>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        numColumns={COLUMNS}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={styles.grid}
        ListHeaderComponent={<ClosetHeader closet={closet} />}
        ListEmptyComponent={
          state.type === 'loading' ? (
            <ActivityIndicator
              size="large"
              color={colors.primary}
              accessibilityLabel="読み込み中"
              style={styles.loading}
            />
          ) : state.type === 'error' ? (
            <ErrorState message={describeApiError(state.error).message} onRetry={closet.reload} />
          ) : filtered ? (
            <AppText size="sm" align="center" style={styles.empty}>
              条件に合うアイテムがありません。
            </AppText>
          ) : (
            <EmptyState
              icon="closet"
              title="アイテムを登録しましょう"
              message={'右上の＋から、服や小物を\n写真で登録できます。'}
              style={styles.emptyCloset}
            />
          )
        }
        ListFooterComponent={<ClosetFooter closet={closet} />}
        renderItem={({ item }) => <ItemTile item={item} onPress={() => closet.openItem(item.id)} />}
      />
    </Screen>
  );
}

/**
 * 検索欄と絞り込みのコンポーネントです。
 *
 * @param props - クローゼットの状態と操作
 * @returns 描画する要素
 */
function ClosetHeader({ closet }: { closet: Closet }) {
  const { filter } = closet;
  return (
    <View style={styles.header}>
      <AppText style={styles.hidden} accessibilityRole="header">
        クローゼット
      </AppText>
      <Toolbar right={<IconButton icon="plus" label="アイテムを追加" onPress={closet.openRegistration} />} />
      <View style={styles.search}>
        <Icon name="search" />
        <TextInput
          value={filter.keyword}
          onChangeText={closet.setKeyword}
          placeholder="アイテムを検索"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="アイテムを検索"
          returnKeyType="search"
          style={styles.searchInput}
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filters}
        accessibilityLabel="絞り込み"
      >
        <View style={styles.filterGroup} accessibilityRole="radiogroup" accessibilityLabel="カテゴリー">
          <ToggleChip
            label="すべて"
            selected={filter.category === null}
            onPress={() => closet.setCategory(null)}
            role="radio"
            style={styles.filter}
          />
          {closet.categories.map((category) => (
            <ToggleChip
              key={category}
              label={Category.label(category)}
              selected={filter.category === category}
              onPress={() => closet.setCategory(category)}
              role="radio"
              style={styles.filter}
            />
          ))}
        </View>
        <ToggleChip
          label="お気に入り"
          selected={filter.favoriteOnly}
          onPress={closet.toggleFavoriteOnly}
          style={styles.filter}
        />
      </ScrollView>
    </View>
  );
}

/**
 * 続きの読み込みのコンポーネントです。
 *
 * @param props - クローゼットの状態と操作
 * @returns 描画する要素
 */
function ClosetFooter({ closet }: { closet: Closet }) {
  const { state } = closet;
  if (state.type !== 'loaded' || (!state.nextCursor && !closet.moreError)) return null;
  return (
    <View style={styles.footer}>
      {closet.moreError && (
        <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert">
          {describeApiError(closet.moreError).message}
        </AppText>
      )}
      {state.nextCursor && (
        <PillButton label="さらに読み込む" onPress={closet.loadMore} busy={closet.loadingMore} submit />
      )}
    </View>
  );
}

/**
 * アイテム一覧の 1 件のコンポーネントです。
 *
 * @param props - アイテム・押したときの処理
 * @returns 描画する要素
 */
function ItemTile({ item, onPress }: { item: ItemSummary; onPress: () => void }) {
  // 描き直しのたびに同じ画像を読み直さないよう、URL が同じなら同じ source を渡す
  const source = useMemo(() => (item.image_url ? { uri: item.image_url } : undefined), [item.image_url]);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={item.is_favorite ? `${item.name}（お気に入り）` : item.name}
      style={styles.tile}
    >
      <Photo source={source} style={styles.photo} />
      {item.is_favorite && (
        <View style={styles.favorite} pointerEvents="none">
          <Icon name="heart" size={18} color={colors.danger} fill={colors.favorite} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingBottom: spacing.xl,
  },
  header: {
    paddingHorizontal: GAP / 2,
  },
  hidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: 15,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
    ...shadow.card,
  },
  searchInput: {
    flex: 1,
    minHeight: 46,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.lg,
    color: colors.text,
  },
  filters: {
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: GAP / 2,
  },
  filterGroup: {
    flexDirection: 'row',
    gap: 7,
  },
  filterScroll: {
    marginVertical: spacing.lg,
    marginHorizontal: -GAP / 2,
  },
  filter: {
    paddingHorizontal: spacing.md,
  },
  footer: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  loading: {
    paddingVertical: spacing.xl,
  },
  grid: {
    marginHorizontal: -GAP / 2,
  },
  row: {
    marginBottom: GAP,
  },
  tile: {
    width: `${100 / COLUMNS}%`,
    paddingHorizontal: GAP / 2,
  },
  photo: {
    aspectRatio: 0.9,
    borderRadius: radius.lg,
  },
  favorite: {
    position: 'absolute',
    top: spacing.xs,
    right: GAP / 2 + spacing.xs,
    padding: spacing.xxs,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceBright,
  },
  empty: {
    paddingVertical: 25,
  },
  emptyCloset: {
    marginHorizontal: GAP / 2,
    marginTop: spacing.sm,
  },
});
