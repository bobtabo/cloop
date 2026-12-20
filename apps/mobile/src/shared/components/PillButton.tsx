import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, shadow, spacing } from '@/shared/theme';

import { AppText } from './AppText';
import { Gradient } from './Gradient';
import { Icon, type IconName } from './Icon';

type PillButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'default' | 'primary' | 'danger';
  icon?: IconName;
  /** 右端に「>」を表示する */
  chevron?: boolean;
  size?: 'md' | 'lg';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** 角丸の大きいボタン。primary は紺のグラデーション。 */
export function PillButton({
  label,
  onPress,
  variant = 'default',
  icon,
  chevron,
  size = 'md',
  accessibilityLabel,
  style,
}: PillButtonProps) {
  const primary = variant === 'primary';
  const contentColor = primary ? colors.textOnPrimary : variant === 'danger' ? colors.danger : colors.text;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.button,
        size === 'lg' && styles.large,
        primary && styles.primary,
        pressed && styles.pressed,
        style,
      ]}
    >
      {primary && (
        <Gradient
          stops={[
            { offset: 0, color: colors.primaryGradientStart },
            { offset: 1, color: colors.primaryGradientEnd },
          ]}
        />
      )}
      <View style={styles.content}>
        {icon && <Icon name={icon} color={contentColor} fill={icon === 'sparkle' ? colors.textOnPrimary : undefined} />}
        <AppText size={size === 'lg' ? 'xl' : 'md'} weight="extrabold" color={contentColor}>
          {label}
        </AppText>
        {chevron && <Icon name="right" size={18} color={contentColor} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 46,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
    ...shadow.card,
  },
  large: {
    minHeight: 54,
  },
  primary: {
    borderColor: colors.primaryGradientEnd,
  },
  pressed: {
    opacity: 0.8,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
});
