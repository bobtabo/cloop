/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Region, Scene } from '@cloop/shared';

import { StyleSheet, View } from 'react-native';

import { EvaluationFields } from '@/features/history';
import { formatDate } from '@/features/history/types/date';
import { AppText, Icon, ItemCollage, PillButton, Screen, ScreenHeader } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

import { useWearRecordForm } from '../hooks/useWearRecordForm';

/**
 * 提案結果からの着用履歴の登録画面のコンポーネントです（#2 §4・#3 §3・§4）。
 * 評価は任意です。
 *
 * @returns 描画する要素
 */
export function WearRecordFormScreen() {
  const form = useWearRecordForm();

  if (form.missing) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title="着用履歴の登録" onBack={form.back} />
        <AppText size="sm" align="center" style={styles.empty}>
          登録する提案結果がありません。
        </AppText>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="着用履歴の登録" onBack={form.back} />
      <View style={styles.summary}>
        <ItemCollage items={form.items} style={styles.collage} />
        <View style={styles.info}>
          <InfoRow icon="calendar" text={formatDate(form.date)} />
          {form.area && <InfoRow icon="pin" text={Region.label(form.area)} />}
          <InfoRow icon="temperature" text={form.scene ? Scene.label(form.scene) : 'シーンの指定なし'} />
        </View>
      </View>

      <AppText size="lg" weight="extrabold" accessibilityRole="header" style={styles.heading}>
        着用時の評価（任意）
      </AppText>
      <EvaluationFields
        value={form.evaluation}
        onChange={form.setEvaluation}
        memoError={form.memoError}
        disabled={form.recording}
      />

      {form.error && (
        <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert" style={styles.alert}>
          {form.error.message}
        </AppText>
      )}

      <PillButton
        label="登録する"
        variant="primary"
        size="lg"
        busy={form.recording}
        submit
        onPress={() => void form.submit()}
        style={styles.submit}
      />
    </Screen>
  );
}

/**
 * 引き継いだ情報の 1 行（アイコンと文言）のコンポーネントです。
 *
 * @param props - アイコン・文言
 * @returns 描画する要素
 */
function InfoRow({ icon, text }: { icon: 'calendar' | 'pin' | 'temperature'; text: string }) {
  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={20} />
      <AppText size="md" weight="semibold" style={styles.infoText}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  alert: {
    marginTop: spacing.sm,
  },
  empty: {
    paddingVertical: 25,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
    borderBottomColor: colors.border,
  },
  collage: {
    width: 110,
    height: 124,
  },
  info: {
    flex: 1,
    gap: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoText: {
    flex: 1,
  },
  heading: {
    marginBottom: spacing.xs,
  },
  submit: {
    marginTop: spacing.xl,
  },
});
