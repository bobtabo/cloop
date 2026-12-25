import { StyleSheet, Text, type ColorValue, type TextProps } from 'react-native';

import { colors, fontFamily, fontSize, type FontSize, type FontWeight } from '@/shared/theme';

type AppTextProps = TextProps & {
  size?: FontSize;
  weight?: FontWeight;
  color?: ColorValue;
  align?: 'left' | 'center' | 'right';
};

/** アプリ共通の文字。フォント（Noto Sans JP）・サイズ・太さをデザイントークンから指定する。 */
export function AppText({
  size = 'md',
  weight = 'regular',
  color = colors.text,
  align,
  style,
  ...props
}: AppTextProps) {
  return (
    <Text
      {...props}
      style={[
        styles.base,
        { fontFamily: fontFamily[weight], fontSize: fontSize[size], lineHeight: fontSize[size] * 1.5, color },
        align && { textAlign: align },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
});
