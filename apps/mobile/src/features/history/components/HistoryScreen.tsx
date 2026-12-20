import { FlatList, StyleSheet, View } from 'react-native';

import { AppText, Icon, Panel, Photo, PillButton, Screen, WarmSurface } from '@/shared/components';
import { radius, spacing } from '@/shared/theme';

import { useWearHistory } from '../hooks/useWearHistory';

/** 着用履歴画面。 */
export function HistoryScreen() {
  const history = useWearHistory();

  return (
    <Screen scroll={false}>
      <FlatList
        data={history.records}
        keyExtractor={(record) => record.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <AppText size="title" weight="extrabold" accessibilityRole="header" style={styles.title}>
            着用履歴
          </AppText>
        }
        ListEmptyComponent={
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
        }
        renderItem={({ item: record }) => (
          <Panel style={styles.card}>
            <View style={styles.cardRow}>
              <Photo source={record.image} style={styles.photo} />
              <View style={styles.cardText}>
                <AppText size="sm">{record.wornOn}</AppText>
                <AppText size="lg" weight="extrabold">
                  {record.name}
                </AppText>
                <AppText size="sm">{record.tags.join('・')}</AppText>
              </View>
            </View>
          </Panel>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingBottom: spacing.xl,
  },
  title: {
    marginTop: spacing.md,
    marginBottom: 14,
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
  card: {
    paddingVertical: spacing.sm,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  photo: {
    width: 76,
    aspectRatio: 1,
    borderRadius: radius.md,
  },
  cardText: {
    flex: 1,
    gap: spacing.xxs,
  },
});
