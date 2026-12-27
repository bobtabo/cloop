/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

export type ProgressStep = { label: string; status: 'done' | 'running' | 'waiting' };

type AiProgressProps = {
  /** 画面の見出し（例: AI画像解析中） */
  title: string;
  steps: ProgressStep[];
};

/**
 * AI の処理中の表示（アイコン・回転するインジケーター・段階ごとの進み具合）のコンポーネントです。
 *
 * @param props - 見出し・段階の一覧
 * @returns 描画する要素
 */
export function AiProgress({ title, steps }: AiProgressProps) {
  return (
    <View>
      <AppText size="xxl" weight="extrabold" align="center" accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      <View style={styles.visual}>
        <View style={styles.bot}>
          <Icon name="bot" size={64} color={colors.primary} strokeWidth={1.6} />
          <View style={styles.sparkle}>
            <Icon name="sparkle" size={22} color={colors.primary} />
          </View>
        </View>
        <ActivityIndicator size="large" color={colors.primary} accessibilityLabel={title} />
      </View>
      <View style={styles.steps} accessibilityRole="list">
        {steps.map((step) => (
          <View
            key={step.label}
            style={styles.step}
            accessible
            accessibilityLabel={`${step.label}：${statusLabel[step.status]}`}
          >
            <View style={styles.stepIcon}>
              {step.status === 'done' && <Icon name="check" size={20} color={colors.primary} strokeWidth={2.4} />}
              {step.status === 'running' && <ActivityIndicator size="small" color={colors.primary} />}
              {step.status === 'waiting' && <View style={styles.waiting} />}
            </View>
            <AppText
              size="md"
              weight={step.status === 'waiting' ? 'regular' : 'bold'}
              color={step.status === 'waiting' ? colors.textMuted : colors.text}
            >
              {step.label}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const statusLabel = { done: '完了', running: '処理中', waiting: '待機中' } as const;

const styles = StyleSheet.create({
  title: {
    marginBottom: spacing.lg,
  },
  visual: {
    alignItems: 'center',
    gap: spacing.xl,
    marginVertical: spacing.xl,
  },
  bot: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 104,
    height: 104,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  sparkle: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.xs,
  },
  steps: {
    alignSelf: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stepIcon: {
    width: 24,
    alignItems: 'center',
  },
  waiting: {
    width: 14,
    height: 14,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.textMuted,
  },
});
