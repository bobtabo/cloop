import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText, Icon, Screen } from '@/shared/components';
import { colors, radius, spacing } from '@/shared/theme';

import { useAnalysis } from '../hooks/useAnalysis';
import { RegistrationHeader } from './RegistrationHeader';
import { RequirePhoto } from './RequirePhoto';
import { StepHeading } from './StepHeading';

/** AI 画像解析中の画面。解析の段階ごとに進み具合を表示する。 */
export function AnalyzingScreen() {
  return (
    <RequirePhoto>
      <AnalyzingContent />
    </RequirePhoto>
  );
}

function AnalyzingContent() {
  const analysis = useAnalysis();

  return (
    <Screen edges={['top', 'bottom']}>
      <RegistrationHeader onBack={analysis.back} />
      <StepHeading title="AI画像解析中" />
      <View style={styles.visual}>
        <View style={styles.bot}>
          <Icon name="bot" size={64} color={colors.primary} strokeWidth={1.6} />
          <View style={styles.sparkle}>
            <Icon name="sparkle" size={22} color={colors.primary} />
          </View>
        </View>
        <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="解析中" />
      </View>
      <View style={styles.steps} accessibilityRole="list">
        {analysis.steps.map((step) => (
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
            <AppText size="md" weight={step.status === 'waiting' ? 'regular' : 'bold'} color={step.status === 'waiting' ? colors.textMuted : colors.text}>
              {step.label}
            </AppText>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const statusLabel = { done: '完了', running: '処理中', waiting: '待機中' } as const;

const styles = StyleSheet.create({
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
