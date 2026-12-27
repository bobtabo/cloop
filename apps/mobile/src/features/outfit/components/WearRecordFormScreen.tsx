/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Feeling, Region, Scene } from '@cloop/shared';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { FeelingIcon } from '@/features/history';
import type { Satisfaction } from '@/features/history/types';
import { formatDate } from '@/features/history/types/date';
import { AppText, fieldStyles, Icon, ItemCollage, PillButton, Screen, ScreenHeader } from '@/shared/components';
import { colors, fontFamily, fontSize, radius, spacing } from '@/shared/theme';

import { useWearRecordForm } from '../hooks/useWearRecordForm';

const satisfactions: Satisfaction[] = [1, 2, 3, 4, 5];

/**
 * 提案結果からの着用履歴の登録画面のコンポーネントです（#2 §4・#3 §3・§4）。評価は任意です。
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
      <AppText size="sm" weight="bold" color={colors.textMuted} style={styles.label}>
        暑さ／寒さ
      </AppText>
      <View style={styles.feelings} accessibilityRole="radiogroup" accessibilityLabel="暑さ／寒さに対する評価">
        {form.feelings.map((feeling) => {
          const selected = form.feeling === feeling;
          return (
            <Pressable
              key={feeling}
              onPress={() => form.toggleFeeling(feeling)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={Feeling.label(feeling)}
              style={[styles.feeling, selected && styles.selected]}
            >
              <FeelingIcon feeling={feeling} size={26} />
              <AppText size="xs" weight={selected ? 'bold' : 'regular'} align="center">
                {Feeling.label(feeling)}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <AppText size="sm" weight="bold" color={colors.textMuted} style={styles.label}>
        満足度
      </AppText>
      <View style={styles.stars} accessibilityRole="radiogroup" accessibilityLabel="満足度">
        {satisfactions.map((value) => {
          const filled = form.satisfaction !== null && value <= form.satisfaction;
          return (
            <Pressable
              key={value}
              onPress={() => form.toggleSatisfaction(value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: form.satisfaction === value }}
              accessibilityLabel={`星${value}`}
              hitSlop={4}
              style={styles.star}
            >
              <Icon
                name="star"
                size={32}
                color={filled ? colors.star : colors.starEmpty}
                fill={filled ? colors.star : undefined}
              />
            </Pressable>
          );
        })}
      </View>

      <AppText size="sm" weight="bold" color={colors.textMuted} style={styles.label}>
        メモ（任意）
      </AppText>
      <TextInput
        value={form.memo}
        onChangeText={form.setMemo}
        placeholder="気づいたことをメモ…"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="メモ"
        multiline
        maxLength={MEMO_MAX_LENGTH}
        textAlignVertical="top"
        style={[fieldStyles.control, styles.memo]}
      />

      {form.memoError && (
        <AppText size="sm" weight="bold" color={colors.danger} accessibilityRole="alert">
          {form.memoError}
        </AppText>
      )}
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

/** メモの文字数の上限（着用履歴の API の上限） */
const MEMO_MAX_LENGTH = 1000;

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
  label: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  feelings: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  feeling: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xxs,
    minHeight: 72,
    paddingVertical: spacing.sm,
    paddingHorizontal: 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
  },
  selected: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  stars: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  star: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memo: {
    minHeight: 96,
    paddingVertical: spacing.sm,
    fontFamily: fontFamily.regular,
    fontSize: fontSize.lg,
    color: colors.text,
  },
  submit: {
    marginTop: spacing.xl,
  },
});
