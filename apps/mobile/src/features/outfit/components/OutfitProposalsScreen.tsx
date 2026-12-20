import { StyleSheet, View } from 'react-native';

import { AppText, Dots, Icon, IconButton, ItemCollage, Panel, PillButton, Screen, ScreenHeader } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useOutfitProposals } from '../hooks/useOutfitProposals';

/** 全身コーディネートの提案画面（#2 §2.3）。AI が考えた組み合わせを切り替えて確認する。 */
export function OutfitProposalsScreen() {
  const proposals = useOutfitProposals();
  const { proposal } = proposals;

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="コーディネート提案" onBack={proposals.back} />
      <View style={styles.carousel}>
        <IconButton icon="back" label="前の提案" onPress={proposals.prev} />
        <View
          style={styles.visual}
          accessible
          accessibilityLabel={`提案${proposals.index + 1}/${proposals.total}：${proposal?.items.map((item) => item.name).join('、')}`}
        >
          <ItemCollage items={proposal?.items ?? []} style={styles.collage} />
        </View>
        <IconButton icon="right" label="次の提案" onPress={proposals.next} />
      </View>
      <Dots total={proposals.total} active={proposals.index} onSelect={proposals.select} label="提案" />
      <Panel title="提案のポイント" style={styles.points}>
        {proposal?.points.map((point) => (
          <View key={point} style={styles.point}>
            <Icon name="check" size={20} color={colors.primary} strokeWidth={2.4} />
            <AppText size="md" weight="semibold" style={styles.pointText}>
              {point}
            </AppText>
          </View>
        ))}
      </Panel>
      <PillButton label="この提案にする" variant="primary" size="lg" onPress={proposals.decide} style={styles.submit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  carousel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  visual: {
    flex: 1,
  },
  collage: {
    aspectRatio: 0.9,
    borderRadius: radius.xl,
  },
  points: {
    paddingBottom: spacing.md,
  },
  point: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 32,
  },
  pointText: {
    flex: 1,
  },
  submit: {
    marginTop: spacing.sm,
  },
});
