/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { describeApiError } from '@cloop/api';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

import { ItemPickerDialog } from '@/features/closet';
import { AppText, EmptyState, ErrorState, IconButton, PillButton, Screen } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

import { useWearHistory } from '../hooks/useWearHistory';
import { WearFilterDialog } from './WearFilterDialog';
import { WearRecordCard } from './WearRecordCard';

/**
 * 着用履歴一覧の画面のコンポーネントです。
 * 期間・着用シーン・アイテムで絞り込め、カレンダー・登録の画面を開けます。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function HistoryScreen() {
  const history = useWearHistory();
  const { state } = history;

  return (
    <Screen scroll={false}>
      <FlatList
        data={state.type === 'loaded' ? state.records : []}
        keyExtractor={(record) => String(record.id)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <AppText size="title" weight="extrabold" accessibilityRole="header" style={styles.title}>
              着用履歴
            </AppText>
            <View style={styles.headerActions}>
              <IconButton
                icon="filter"
                label={history.isFiltered ? '絞り込み（条件あり）' : '絞り込み'}
                selected={history.isFiltered}
                fill={history.isFiltered ? colors.primary : undefined}
                color={history.isFiltered ? colors.primary : undefined}
                onPress={history.openFilter}
              />
              <IconButton icon="calendar" label="カレンダーで見る" onPress={history.openCalendar} />
              <IconButton icon="plus" label="着用履歴を登録" onPress={history.openNew} />
            </View>
          </View>
        }
        ListEmptyComponent={
          state.type === 'loading' ? (
            <ActivityIndicator color={colors.primary} accessibilityLabel="着用履歴を読み込み中" style={styles.status} />
          ) : state.type === 'error' ? (
            <ErrorState message={describeApiError(state.error).message} onRetry={history.reload} />
          ) : history.isEmpty ? (
            <EmptyState
              icon="history"
              title="着用履歴はまだありません"
              message={'コーディネート提案の結果や、\n右上の「＋」から着用したコーデを登録できます。'}
              action={<PillButton label="着用履歴を登録" icon="plus" variant="primary" onPress={history.openNew} />}
            />
          ) : (
            <AppText size="sm" align="center" style={styles.status}>
              該当する着用履歴はありません。
            </AppText>
          )
        }
        renderItem={({ item: record }) => (
          <WearRecordCard record={record} onPress={() => history.openRecord(record.id)} />
        )}
        ListFooterComponent={
          state.type === 'loaded' ? (
            <View style={styles.footer}>
              {history.moreError && (
                <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert">
                  続きを読み込めませんでした。もう一度お試しください。
                </AppText>
              )}
              {state.nextCursor && (
                <PillButton label="さらに読み込む" busy={history.loadingMore} onPress={history.loadMore} />
              )}
            </View>
          ) : undefined
        }
      />
      <WearFilterDialog history={history} />
      <ItemPickerDialog
        visible={history.dialog === 'items'}
        title="着用したアイテムで絞り込む"
        selected={history.filter.items}
        max={history.maxItems}
        onToggle={history.toggleItem}
        onClose={history.closeItemPicker}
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
    marginBottom: spacing.md,
  },
  title: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
  },
  status: {
    paddingVertical: 25,
  },
  footer: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
