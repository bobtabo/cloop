import { FlatList, StyleSheet, TextInput, View } from 'react-native';

import { AppText, Icon, IconButton, PillButton, Screen, WarmSurface } from '@/shared/components';
import { colors, fontFamily, fontSize, radius, shadow, spacing } from '@/shared/theme';

import { useWearHistory } from '../hooks/useWearHistory';
import { WearFilterDialog } from './WearFilterDialog';
import { WearRecordCard } from './WearRecordCard';

/** 着用履歴画面（一覧）。1 件以上あれば検索・カレンダー・分析を使える。 */
export function HistoryScreen() {
  const history = useWearHistory();

  return (
    <Screen scroll={false}>
      <FlatList
        data={history.records}
        keyExtractor={(record) => record.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <AppText size="title" weight="extrabold" accessibilityRole="header" style={styles.title}>
                着用履歴
              </AppText>
              {!history.isEmpty && (
                <View style={styles.headerActions}>
                  <IconButton icon="calendar" label="カレンダーで見る" onPress={history.openCalendar} />
                  <IconButton icon="chart" label="着用実績の分析" onPress={history.openAnalysis} />
                </View>
              )}
            </View>
            {!history.isEmpty && (
              <View style={styles.searchRow}>
                <View style={styles.search}>
                  <Icon name="search" />
                  <TextInput
                    value={history.query}
                    onChangeText={history.setQuery}
                    placeholder="期間・アイテム・シーンで検索"
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel="着用履歴を検索"
                    returnKeyType="search"
                    style={styles.searchInput}
                  />
                </View>
                <IconButton
                  icon="filter"
                  label={history.isFiltered ? '絞り込み（条件あり）' : '絞り込み'}
                  selected={history.isFiltered}
                  fill={history.isFiltered ? colors.primary : undefined}
                  color={history.isFiltered ? colors.primary : undefined}
                  onPress={history.openFilter}
                />
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          history.isEmpty ? (
            <WarmSurface style={styles.empty}>
              <Icon name="history" size={36} />
              <AppText size="xl" weight="extrabold" align="center" style={styles.emptyTitle}>
                着用履歴はまだありません
              </AppText>
              <AppText size="sm" align="center" style={styles.emptyMessage}>
                {'コーディネートのメニューから\n着用したコーデを記録できます。'}
              </AppText>
              <PillButton label="コーデを提案" variant="primary" onPress={history.suggestOutfit} />
            </WarmSurface>
          ) : (
            <AppText size="sm" align="center" style={styles.noResult}>
              該当する着用履歴はありません。
            </AppText>
          )
        }
        renderItem={({ item: record }) => <WearRecordCard record={record} onPress={() => history.openRecord(record.id)} />}
      />
      <WearFilterDialog
        visible={history.filterOpen}
        filter={history.filter}
        options={history.filterOptions}
        onChange={history.setFilter}
        onReset={history.resetFilter}
        onClose={history.closeFilter}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  title: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  search: {
    flex: 1,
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
  empty: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: spacing.md,
  },
  emptyTitle: {
    marginTop: spacing.sm,
  },
  emptyMessage: {
    marginTop: 9,
    marginBottom: spacing.lg,
  },
  noResult: {
    paddingVertical: 25,
  },
});
