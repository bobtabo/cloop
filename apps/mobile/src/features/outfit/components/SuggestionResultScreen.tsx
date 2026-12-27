/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category } from '@cloop/shared';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  AppText,
  Icon,
  ItemCollage,
  Panel,
  PillButton,
  Screen,
  ScreenHeader,
  type IconName,
} from '@/shared/components';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import { useSuggestionResult } from '../hooks/useSuggestionResult';
import { ItemPickerDialog } from './ItemPickerDialog';

/**
 * 提案結果・再提案の画面のコンポーネントです（#2 §2.4・§3）。
 *
 * @returns 描画する要素
 */
export function SuggestionResultScreen() {
  const screen = useSuggestionResult();
  const { result } = screen;

  if (!result) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="提案結果" onBack={screen.back} />
        <AppText size="sm" align="center" style={styles.empty}>
          提案結果がありません。
        </AppText>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="提案結果" onBack={screen.back} />
      <View style={styles.summary}>
        <ItemCollage items={result.items} style={styles.collage} />
        <View style={styles.items} accessibilityRole="list">
          {result.items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <AppText size="xs" color={colors.textMuted} style={styles.category}>
                {Category.label(item.category)}
              </AppText>
              <AppText size="sm" weight="bold" style={styles.itemName}>
                {item.name}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      <Panel
        title={result.reproposals > 0 ? `提案理由（再提案 ${result.reproposals} 回目）` : '提案理由'}
        icon="bot"
        style={styles.panel}
      >
        <AppText size="md" style={styles.reason} accessibilityLiveRegion="polite">
          {result.reason}
        </AppText>
      </Panel>

      <Panel title="再提案" icon="refresh" style={styles.panel}>
        <View style={styles.options}>
          <ReproposalOption icon="refresh" title="コーディネート全体を変更" onPress={screen.reproposeAll} />
          <ReproposalOption
            icon="shirt"
            title="特定のアイテムを変更"
            description="例：トップスだけ変更"
            onPress={() => screen.openDialog('change')}
          />
          <ReproposalOption
            icon="lock"
            title="特定のアイテムを維持"
            description="例：このアウターは維持して再提案"
            onPress={() => screen.openDialog('keep')}
          />
        </View>
      </Panel>

      <PillButton
        label="この服装で着用履歴に登録"
        variant="primary"
        size="lg"
        onPress={screen.record}
        style={styles.submit}
      />

      <ItemPickerDialog
        visible={screen.dialog !== null}
        title={screen.dialog === 'keep' ? '維持するアイテム' : '変更するアイテム'}
        items={result.items}
        isSelected={screen.isTarget}
        onToggle={screen.toggleTarget}
        onClose={screen.closeDialog}
        submit={{ label: '再提案する', onPress: screen.submitDialog, disabled: !screen.canSubmitDialog, network: true }}
      />
    </Screen>
  );
}

type ReproposalOptionProps = { icon: IconName; title: string; description?: string; onPress: () => void };

/**
 * 再提案の選択肢のコンポーネントです。
 *
 * @param props - アイコン・見出し・説明・押したときの処理
 * @returns 描画する要素
 */
function ReproposalOption({ icon, title, description, onPress }: ReproposalOptionProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={description ? `${title}（${description}）` : title}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      <Icon name={icon} size={24} color={colors.primary} />
      <View style={styles.optionText}>
        <AppText size="md" weight="extrabold">
          {title}
        </AppText>
        {description && (
          <AppText size="xs" color={colors.textMuted}>
            {description}
          </AppText>
        )}
      </View>
      <Icon name="right" size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  empty: {
    paddingVertical: 25,
  },
  summary: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  collage: {
    width: 150,
    height: 170,
    borderRadius: radius.xl,
  },
  items: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.xs,
  },
  itemRow: {
    gap: 0,
  },
  category: {
    lineHeight: 16,
  },
  itemName: {
    lineHeight: 20,
  },
  panel: {
    paddingBottom: spacing.md,
  },
  reason: {
    lineHeight: 24,
  },
  options: {
    gap: spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
    ...shadow.card,
  },
  pressed: {
    opacity: 0.8,
  },
  optionText: {
    flex: 1,
  },
  submit: {
    marginTop: spacing.sm,
  },
});
