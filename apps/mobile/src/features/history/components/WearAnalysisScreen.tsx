import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Icon, Panel, Photo, Screen, ScreenHeader, ToggleChip, type IconName } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useWearAnalysis, type ItemRanking, type Share } from '../hooks/useWearAnalysis';
import type { Season } from '../types/date';
import { DonutChart, RatioBar } from './charts';

const seasonColors: Record<Season, string> = {
  春: colors.seasonSpring,
  夏: colors.seasonSummer,
  秋: colors.seasonAutumn,
  冬: colors.seasonWinter,
};

const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;

/** 着用実績の分析（サマリー・アイテム・傾向）。 */
export function WearAnalysisScreen() {
  const analysis = useWearAnalysis();

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="着用実績の分析" onBack={analysis.back} />
      <View style={styles.tabs} accessibilityRole="tablist">
        {analysis.tabs.map((tab) => (
          <ToggleChip
            key={tab}
            label={tab}
            selected={analysis.tab === tab}
            onPress={() => analysis.setTab(tab)}
            style={styles.tab}
          />
        ))}
      </View>

      {analysis.tab === 'サマリー' && (
        <>
          <Section icon="chart" title={`${analysis.year}年の着用状況`}>
            <View style={styles.stats}>
              <Stat value={`${analysis.recordedDays}`} unit="日" label="着用記録" />
              <Stat value={`${analysis.wornItemCount}`} unit="点" label="着用アイテム" />
              <Stat value={percent(analysis.utilization)} label="クローゼット活用率" />
            </View>
          </Section>
          <Section icon="crown" iconColor={colors.star} title="よく着ているアイテム">
            {analysis.ranking[0] ? (
              <RankingRow ranking={analysis.ranking[0]} large />
            ) : (
              <AppText size="sm" color={colors.textMuted}>
                着用したアイテムはありません。
              </AppText>
            )}
          </Section>
          <Section icon="closet" title="季節ごとの着用傾向">
            <View style={styles.donutRow}>
              <DonutChart segments={analysis.seasons.map((season) => ({ ratio: season.ratio, color: seasonColors[season.label] }))} />
              <View style={styles.legend}>
                {analysis.seasons.map((season) => (
                  <View
                    key={season.label}
                    style={styles.legendRow}
                    accessible
                    accessibilityLabel={`${season.label}：${percent(season.ratio)}`}
                  >
                    <View style={[styles.legendDot, { backgroundColor: seasonColors[season.label] }]} />
                    <AppText size="lg" weight="bold" style={styles.legendLabel}>
                      {season.label}
                    </AppText>
                    <AppText size="lg" weight="extrabold">
                      {percent(season.ratio)}
                    </AppText>
                  </View>
                ))}
              </View>
            </View>
          </Section>
        </>
      )}

      {analysis.tab === 'アイテム' && (
        <>
          <Section icon="crown" iconColor={colors.star} title="着用日数ランキング">
            <View style={styles.rankingList}>
              {analysis.ranking.map((ranking, index) => (
                <RankingRow key={ranking.item.id} ranking={ranking} rank={index + 1} />
              ))}
            </View>
          </Section>
          <Section icon="closet" title={`${analysis.year}年に着ていないアイテム`}>
            {analysis.unworn.length > 0 ? (
              <View style={styles.unworn}>
                {analysis.unworn.map((item) => (
                  <View key={item.id} style={styles.unwornItem} accessible accessibilityLabel={item.name}>
                    <Photo source={item.image} fit="contain" style={styles.unwornPhoto} />
                    <AppText size="xs" align="center" numberOfLines={1}>
                      {item.name}
                    </AppText>
                  </View>
                ))}
              </View>
            ) : (
              <AppText size="sm" color={colors.textMuted}>
                クローゼットのアイテムをすべて着ています。
              </AppText>
            )}
          </Section>
        </>
      )}

      {analysis.tab === '傾向' && (
        <>
          <Section icon="sun" iconColor={colors.sunStroke} title="天候">
            <ShareBars shares={analysis.weathers} />
          </Section>
          <Section icon="temperature" title="体感評価">
            <ShareBars shares={analysis.feelings} />
          </Section>
          <Section icon="pin" title="着用シーン">
            <ShareBars shares={analysis.scenes} />
          </Section>
        </>
      )}
    </Screen>
  );
}

type SectionProps = { icon: IconName; iconColor?: string; title: string; children: ReactNode };

function Section({ icon, iconColor = colors.primary, title, children }: SectionProps) {
  return (
    <Panel style={styles.section}>
      <View style={styles.sectionHeading}>
        <Icon name={icon} size={26} color={iconColor} />
        <AppText size="xl" weight="extrabold" accessibilityRole="header">
          {title}
        </AppText>
      </View>
      {children}
    </Panel>
  );
}

function Stat({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}：${value}${unit ?? ''}`}>
      <AppText size="title" weight="extrabold">
        {value}
        {unit && (
          <AppText size="md" weight="bold">
            {unit}
          </AppText>
        )}
      </AppText>
      <AppText size="xs" align="center" color={colors.textMuted}>
        {label}
      </AppText>
    </View>
  );
}

function RankingRow({ ranking, rank, large }: { ranking: ItemRanking; rank?: number; large?: boolean }) {
  const { item, days, ratio } = ranking;
  return (
    <View
      style={styles.rankingRow}
      accessible
      accessibilityLabel={`${rank ? `${rank}位、` : ''}${item.name}、${days}日`}
    >
      {rank !== undefined && (
        <AppText size="md" weight="extrabold" color={colors.textMuted} style={styles.rank}>
          {rank}
        </AppText>
      )}
      <Photo source={item.image} fit="contain" style={large ? styles.rankingPhotoLarge : styles.rankingPhoto} />
      <View style={styles.rankingBody}>
        <AppText size={large ? 'xl' : 'md'} weight="extrabold" numberOfLines={1}>
          {item.name}
        </AppText>
        <View style={styles.rankingBar}>
          <View style={styles.barFill}>
            <RatioBar ratio={ratio} />
          </View>
          <AppText size={large ? 'xl' : 'md'} weight="extrabold">
            {days}日
          </AppText>
        </View>
      </View>
    </View>
  );
}

function ShareBars<T extends string>({ shares }: { shares: Share<T>[] }) {
  return (
    <View style={styles.shares}>
      {shares.map((share) => (
        <View
          key={share.label}
          style={styles.shareRow}
          accessible
          accessibilityLabel={`${share.label}：${share.count}日、${percent(share.ratio)}`}
        >
          <AppText size="sm" weight="bold" style={styles.shareLabel}>
            {share.label}
          </AppText>
          <View style={styles.barFill}>
            <RatioBar ratio={share.ratio} />
          </View>
          <AppText size="sm" weight="bold" align="right" style={styles.shareValue}>
            {percent(share.ratio)}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: spacing.md,
  },
  tab: {
    flex: 1,
  },
  section: {
    paddingBottom: spacing.md,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 40,
    marginBottom: spacing.sm,
  },
  stats: {
    flexDirection: 'row',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  donutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  legend: {
    gap: spacing.sm,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  legendDot: {
    width: 18,
    height: 18,
    borderRadius: radius.full,
  },
  legendLabel: {
    width: 28,
  },
  rankingList: {
    gap: spacing.sm,
  },
  rankingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rank: {
    width: 20,
    textAlign: 'center',
  },
  rankingPhoto: {
    width: 48,
    height: 48,
    borderRadius: radius.sm,
  },
  rankingPhotoLarge: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
  },
  rankingBody: {
    flex: 1,
    gap: spacing.xxs,
  },
  rankingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  barFill: {
    flex: 1,
  },
  unworn: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  unwornItem: {
    width: 72,
    gap: spacing.xxs,
  },
  unwornPhoto: {
    width: 72,
    height: 72,
    borderRadius: radius.sm,
  },
  shares: {
    gap: spacing.sm,
  },
  shareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  shareLabel: {
    width: 124,
  },
  shareValue: {
    width: 44,
  },
});
