import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, IconButton, Photo, PillButton, Screen, ScreenHeader } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useItemCandidates } from '../hooks/useItemCandidates';

/** アイテム候補の提案画面（#2 §2.3）。カテゴリごとの候補から、自分で組み合わせを決める。 */
export function ItemCandidatesScreen() {
  const candidates = useItemCandidates();

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="アイテム候補" onBack={candidates.back} />
      <AppText size="sm" color={colors.textMuted} style={styles.lead}>
        カテゴリごとに、着たいアイテムを 1 つずつ選んでください。
      </AppText>
      {candidates.groups.map((group) => (
        <View key={group.category} style={styles.group}>
          <View style={styles.groupHeading}>
            <AppText size="lg" weight="extrabold" accessibilityRole="header">
              {group.category}
            </AppText>
            <IconButton
              icon="refresh"
              label={`${group.category}の候補を出し直す`}
              size={22}
              onPress={() => candidates.reshuffle(group.category)}
            />
          </View>
          <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={group.category}>
            {group.items.map((item) => {
              const selected = candidates.isSelected(group.category, item.id);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => candidates.toggle(group.category, item.id)}
                  accessibilityRole="radio"
                  accessibilityLabel={item.name}
                  accessibilityState={{ checked: selected }}
                  style={styles.cell}
                >
                  <View style={[styles.frame, selected && styles.selected]}>
                    <Photo source={item.image} fit="contain" style={styles.photo} />
                  </View>
                  <AppText size="xs" align="center" numberOfLines={1} weight={selected ? 'bold' : 'regular'}>
                    {item.name}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      <PillButton
        label={`この組み合わせにする（${candidates.selectedCount}点）`}
        variant="primary"
        size="lg"
        disabled={candidates.selectedCount === 0}
        onPress={candidates.decide}
        style={styles.submit}
      />
    </Screen>
  );
}

/** 1 行に並べる候補の数 */
const COLUMNS = 3;

const styles = StyleSheet.create({
  lead: {
    marginBottom: spacing.sm,
  },
  group: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.border,
  },
  groupHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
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
  submit: {
    marginTop: spacing.lg,
  },
});
