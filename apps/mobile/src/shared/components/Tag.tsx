import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme';

import { AppText } from './AppText';

type TagProps = {
  label: string;
  tone?: 'warm' | 'neutral' | 'success';
};

const toneStyles = {
  warm: { backgroundColor: colors.tag, color: colors.text },
  neutral: { backgroundColor: colors.badge, color: colors.text },
  success: { backgroundColor: colors.connectedBackground, color: colors.connectedText },
} as const;

/** 小さなラベル（コーデのテイスト、連携状態のバッジ）。 */
export function Tag({ label, tone = 'warm' }: TagProps) {
  const toneStyle = toneStyles[tone];
  return (
    <View style={[styles.tag, { backgroundColor: toneStyle.backgroundColor }]}>
      <AppText size={tone === 'warm' ? 'sm' : 'xs'} weight="bold" color={toneStyle.color}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    borderRadius: radius.full,
    paddingVertical: 3,
    paddingHorizontal: spacing.sm,
  },
});
