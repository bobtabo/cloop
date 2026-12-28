/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useOnline } from '@/shared/hooks/useOnline';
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
  disabled?: boolean;
  /**
   * 送信中。
   * 押せないようにし、読み上げにも伝える（#33）
   */
  busy?: boolean;
  /**
   * サーバーに送るボタン。
   * オフラインのあいだは押せないようにする（#41）
   */
  submit?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * 角丸の大きいボタンのコンポーネントです。
 * primary は紺のグラデーションです。
 *
 * @param props - 文言・押したときの処理・種類・アイコン・大きさ・無効か・処理中か など
 * @returns 描画する要素
 */
export function PillButton({
  label,
  onPress,
  variant = 'default',
  icon,
  chevron,
  size = 'md',
  accessibilityLabel,
  disabled,
  busy,
  submit,
  style,
}: PillButtonProps) {
  const online = useOnline();
  const unavailable = Boolean(disabled || busy || (submit && !online));
  const primary = variant === 'primary';
  const contentColor = primary ? colors.textOnPrimary : variant === 'danger' ? colors.danger : colors.text;

  return (
    <Pressable
      onPress={onPress}
      disabled={unavailable}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: unavailable, busy: Boolean(busy) }}
      style={({ pressed }) => [styles.shadow, (pressed || unavailable) && styles.pressed, style]}
    >
      <View style={[styles.button, size === 'lg' && styles.large, primary && styles.primary]}>
        {primary && (
          <Gradient
            stops={[
              { offset: 0, color: colors.primaryGradientStart },
              { offset: 1, color: colors.primaryGradientEnd },
            ]}
          />
        )}
        <View style={styles.content}>
          {icon && (
            <Icon name={icon} color={contentColor} fill={icon === 'sparkle' ? colors.textOnPrimary : undefined} />
          )}
          <AppText size={size === 'lg' ? 'xl' : 'md'} weight="extrabold" color={contentColor}>
            {label}
          </AppText>
          {chevron && <Icon name="right" size={18} color={contentColor} />}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  /** 影は外側に付ける（内側は角丸で切り抜くため、同じ要素に付けると iOS で影が消える） */
  shadow: {
    borderRadius: radius.full,
    ...shadow.card,
  },
  button: {
    minHeight: 46,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderControl,
    backgroundColor: colors.surfaceBright,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    overflow: 'hidden',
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
