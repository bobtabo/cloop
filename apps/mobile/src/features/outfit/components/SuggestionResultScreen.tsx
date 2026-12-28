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
  LoadingOverlay,
  Panel,
  PillButton,
  Screen,
  ScreenHeader,
  type IconName,
} from '@/shared/components';
import { colors, radius, shadow, spacing } from '@/shared/theme';

import { useSuggestionResult } from '../hooks/useSuggestionResult';
import type { SuggestedItem } from '../types';
import { TargetItemsDialog } from './TargetItemsDialog';

/**
 * 提案結果・再提案の画面のコンポーネントです（#2 §2.4・§3）。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SuggestionResultScreen() {
  const screen = useSuggestionResult();
  const busy = screen.working !== null;

  if (screen.missing) {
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
      <OutfitSummary items={screen.items} />

      <Panel title={screen.changed ? '提案理由（再提案）' : '提案理由'} icon="bot" style={styles.panel}>
        <AppText size="md" style={styles.reason} accessibilityLiveRegion="polite">
          {screen.customized ? `（AI の提案の理由）${screen.reason}` : screen.reason}
        </AppText>
      </Panel>

      {screen.error && (
        <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert" style={styles.alert}>
          {screen.error.message}
        </AppText>
      )}

      <Panel title="再提案" icon="refresh" style={styles.panel}>
        <View style={styles.options}>
          <ReproposalOption
            icon="refresh"
            title="コーディネート全体を変更"
            disabled={busy}
            onPress={() => void screen.reproposeAll()}
          />
          <ReproposalOption
            icon="shirt"
            title="特定のアイテムを変更"
            description="例：トップスだけ変更"
            disabled={busy}
            onPress={() => screen.openDialog('change_items')}
          />
          <ReproposalOption
            icon="lock"
            title="特定のアイテムを維持"
            description="例：このアウターは維持して再提案"
            disabled={busy}
            onPress={() => screen.openDialog('keep_items')}
          />
          {screen.changed && (
            <ReproposalOption
              icon="back"
              title="元の提案に戻す"
              description="はじめに提案したコーディネートに戻します"
              disabled={busy}
              onPress={() => void screen.revert()}
            />
          )}
        </View>
      </Panel>

      <PillButton
        label="この服装で着用履歴に登録"
        variant="primary"
        size="lg"
        disabled={!screen.canRecord || busy}
        onPress={screen.record}
        style={styles.submit}
      />
      {!screen.canRecord && (
        <AppText size="sm" align="center" color={colors.textMuted} style={styles.note}>
          明日の服装は、明日になってから着用履歴に登録できます。
        </AppText>
      )}

      <TargetItemsDialog
        visible={screen.dialog !== null}
        title={screen.dialog === 'keep_items' ? '維持するアイテム' : '変更するアイテム'}
        items={screen.outfitItems}
        isSelected={screen.isTarget}
        onToggle={screen.toggleTarget}
        onClose={screen.closeDialog}
        submit={{
          label: '再提案する',
          onPress: () => void screen.submitDialog(),
          disabled: !screen.canSubmitDialog,
          network: true,
        }}
      />
      <LoadingOverlay
        visible={busy}
        message={screen.working === 'revert' ? '元の提案に戻しています…' : 'AI が再提案しています…'}
        description={screen.working === 'revert' ? undefined : '少し時間がかかることがあります。'}
      />
    </Screen>
  );
}

type ReproposalOptionProps = {
  icon: IconName;
  title: string;
  description?: string;
  disabled?: boolean;
  onPress: () => void;
};

/**
 * 提案した服装（コラージュとアイテムの一覧）のコンポーネントです。
 *
 * @param props - 着用するアイテム
 * @returns 描画する要素
 */
function OutfitSummary({ items }: { items: readonly SuggestedItem[] }) {
  return (
    <View style={styles.summary}>
      <ItemCollage items={items} style={styles.collage} />
      <View style={styles.items} accessibilityRole="list">
        {items.map((item) => (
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
  );
}

/**
 * 再提案の選択肢のコンポーネントです。
 *
 * @param props - アイコン・見出し・説明・押せないか・押したときの処理
 * @returns 描画する要素
 */
function ReproposalOption({ icon, title, description, disabled, onPress }: ReproposalOptionProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={description ? `${title}（${description}）` : title}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.option, pressed && styles.pressed, disabled && styles.disabled]}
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
  alert: {
    marginBottom: spacing.md,
  },
  note: {
    marginTop: spacing.sm,
  },
  disabled: {
    opacity: 0.5,
  },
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
