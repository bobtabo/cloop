/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText, Icon, IconButton, Photo, Screen, ToggleChip, Toolbar, EmptyState } from '@/shared/components';
import { colors, fontFamily, fontSize, radius, shadow, spacing } from '@/shared/theme';

import { useCloset } from '../hooks/useCloset';
import { categoryFilterLabel, type Item } from '../types';

const COLUMNS = 3;
/** タイルの間隔。各タイルの左右に半分ずつ余白を取り、列幅を均等にする */
const GAP = 7;

/**
 * クローゼット画面（アイテム一覧）のコンポーネントです。
 *
 * @param props - 最初に絞り込むカテゴリー
 * @returns 描画する要素
 */
export function ClosetScreen({ initialCategory }: { initialCategory?: string }) {
  const closet = useCloset(initialCategory);

  return (
    <Screen scroll={false}>
      <FlatList
        data={closet.visibleItems}
        keyExtractor={(item) => item.id}
        numColumns={COLUMNS}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={styles.grid}
        ListHeaderComponent={
          <View style={styles.header}>
            <AppText style={styles.hidden} accessibilityRole="header">
              クローゼット
            </AppText>
            <Toolbar right={<IconButton icon="plus" label="アイテムを追加" onPress={closet.openRegistration} />} />
            {!closet.isEmpty && (
              <>
                <View style={styles.search}>
                  <Icon name="search" />
                  <TextInput
                    value={closet.query}
                    onChangeText={closet.setQuery}
                    placeholder="アイテムを検索"
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel="アイテムを検索"
                    returnKeyType="search"
                    style={styles.searchInput}
                  />
                </View>
                <View style={styles.filters} accessibilityLabel="カテゴリー">
                  {closet.filters.map((filter) => (
                    <ToggleChip
                      key={filter}
                      label={categoryFilterLabel(filter)}
                      selected={closet.filter === filter}
                      onPress={() => closet.setFilter(filter)}
                      style={styles.filter}
                    />
                  ))}
                </View>
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          closet.isEmpty ? (
            <EmptyState
              icon="closet"
              title="アイテムはまだありません"
              message={'右上の＋から、服や小物を\n写真で登録できます。'}
              style={styles.emptyCloset}
            />
          ) : (
            <AppText size="sm" align="center" style={styles.empty}>
              該当するアイテムはありません。
            </AppText>
          )
        }
        renderItem={({ item }) => <ItemTile item={item} onPress={() => closet.openItem(item.id)} />}
      />
    </Screen>
  );
}

/**
 * アイテム一覧の 1 件のコンポーネントです。
 *
 * @param props - アイテム・押したときの処理
 * @returns 描画する要素
 */
function ItemTile({ item, onPress }: { item: Item; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={item.name} style={styles.tile}>
      <Photo source={item.image} style={styles.photo} />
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
    marginVertical: spacing.lg,
  },
  filter: {
    flex: 1,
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
  empty: {
    paddingVertical: 25,
  },
  emptyCloset: {
    marginHorizontal: GAP / 2,
    marginTop: spacing.sm,
  },
});
