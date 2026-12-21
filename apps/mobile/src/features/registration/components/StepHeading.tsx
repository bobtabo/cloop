import { StyleSheet, View } from 'react-native';

import { AppText } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

type StepHeadingProps = {
  title: string;
  description?: string;
};

/** 登録の各段階の見出しと説明。 */
export function StepHeading({ title, description }: StepHeadingProps) {
  return (
    <View style={styles.heading}>
      <AppText size="xxl" weight="extrabold" align="center" accessibilityRole="header">
        {title}
      </AppText>
      {description && (
        <AppText size="sm" align="center" color={colors.textMuted}>
          {description}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
});
