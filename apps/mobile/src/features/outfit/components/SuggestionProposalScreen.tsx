/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Dots,
  Icon,
  IconButton,
  ItemCollage,
  LoadingOverlay,
  Photo,
  PillButton,
  Screen,
  ScreenHeader,
} from '@/shared/components';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import { useSuggestionProposal } from '../hooks/useSuggestionProposal';

/**
 * コーディネート提案の画面のコンポーネントです。
 * 全身コーディネートの提案と、カテゴリーごとのアイテム候補を 1 画面にまとめます。
 * 提案を選んだうえで、候補からアイテムを入れ替えて組み合わせを決めます（#2 §2.3 の 2 方式を統合）。
 *
 * @returns 描画する要素
 */
export function SuggestionProposalScreen() {
  const screen = useSuggestionProposal();
  const outfitLabel = screen.items.map((item) => item.name).join('、');

  if (screen.missing) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="コーディネート提案" onBack={screen.back} />
        <AppText size="sm" align="center" style={styles.missing}>
          提案結果がありません。
        </AppText>
      </Screen>
    );
  }

  if (screen.unavailable) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="コーディネート提案" onBack={screen.back} />
        <View style={styles.empty}>
          <AppText size="md" weight="bold" align="center">
            条件に合うアイテムが見つかりませんでした
          </AppText>
          <AppText size="sm" align="center" color={colors.textMuted}>
            避けたいアイテムを減らすか、クローゼットにアイテムを登録してから、もう一度お試しください。
          </AppText>
          <PillButton label="条件を変更する" variant="primary" onPress={screen.back} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="コーディネート提案" onBack={screen.back} />

      <View style={styles.carousel}>
        <IconButton icon="back" label="前の提案" onPress={screen.prev} />
        <View
          style={styles.visual}
          accessible
          accessibilityLabel={`提案${screen.index + 1}/${screen.total}${screen.customized ? '（入れ替えあり）' : ''}：${outfitLabel}`}
        >
          <ItemCollage items={screen.items} style={styles.collage} />
          {screen.customized && (
            <View style={styles.badge}>
              <AppText size="xs" weight="bold" color={colors.textOnPrimary}>
                入れ替えあり
              </AppText>
            </View>
          )}
        </View>
        <IconButton icon="right" label="次の提案" onPress={screen.next} />
      </View>
      <Dots total={screen.total} active={screen.index} onSelect={screen.select} label="提案" />

      {screen.reason && (
        <View style={styles.points}>
          <View style={styles.point}>
            <Icon name="bot" size={18} color={colors.primary} />
            <AppText size="sm" weight="semibold" style={styles.pointText}>
              {screen.customized ? `（AI の提案の理由）${screen.reason}` : screen.reason}
            </AppText>
          </View>
        </View>
      )}
      {screen.error && (
        <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert" style={styles.alert}>
          {screen.error.message}
        </AppText>
      )}

      <View style={styles.sectionHeading}>
        <AppText size="lg" weight="extrabold" accessibilityRole="header">
          アイテム候補
        </AppText>
        {screen.customized && (
          <Pressable onPress={screen.resetCustomization} accessibilityRole="button" style={styles.reset}>
            <AppText size="sm" weight="bold" color={colors.primary}>
              提案に戻す
            </AppText>
          </Pressable>
        )}
      </View>
      <AppText size="xs" color={colors.textMuted} style={styles.lead}>
        候補を選ぶと、組み合わせのアイテムを入れ替えます。選択中のアイテムをもう一度選ぶと外します。
      </AppText>
      {screen.candidates.map((group) => (
        <View key={group.category} style={styles.group}>
          <View style={styles.groupHeading}>
            <AppText size="md" weight="extrabold">
              {Category.label(group.category)}
            </AppText>
            <IconButton
              icon="refresh"
              label={`${Category.label(group.category)}の候補を出し直す`}
              size={20}
              onPress={() => void screen.reshuffle(group.category)}
            />
          </View>
          <View style={styles.row}>
            {group.items.map((item) => {
              const selected = screen.isInOutfit(item.id);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => screen.toggleCandidate(item)}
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
      ))}

      <PillButton
        label={`この組み合わせにする（${screen.items.length}点）`}
        variant="primary"
        size="lg"
        disabled={screen.items.length === 0 || screen.working !== null}
        onPress={screen.decide}
        style={styles.submit}
      />
      <LoadingOverlay
        visible={screen.working !== null}
        message="AI が候補を出し直しています…"
        description="少し時間がかかることがあります。"
      />
    </Screen>
  );
}

/** 1 行に並べる候補の数 */
const COLUMNS = 3;

const styles = StyleSheet.create({
  missing: {
    marginTop: spacing.xl,
  },
  alert: {
    marginBottom: spacing.md,
  },
  reset: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  empty: {
    gap: spacing.md,
    paddingVertical: 25,
  },
  carousel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  visual: {
    flex: 1,
  },
  collage: {
    aspectRatio: 1.1,
    borderRadius: radius.xl,
    ...shadow.card,
  },
  badge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  points: {
    gap: spacing.xxs,
    marginBottom: spacing.md,
  },
  point: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pointText: {
    flex: 1,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: colors.border,
  },
  lead: {
    marginBottom: spacing.xs,
  },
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
  submit: {
    marginTop: spacing.lg,
  },
});
