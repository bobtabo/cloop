/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StyleSheet, Text, type ColorValue, type TextProps } from 'react-native';

import { colors, fontFamily, fontSize, type FontSize, type FontWeight } from '@/shared/theme';

type AppTextProps = TextProps & {
  size?: FontSize;
  weight?: FontWeight;
  color?: ColorValue;
  align?: 'left' | 'center' | 'right';
};

/**
 * アプリ共通の文字のコンポーネントです。
 * フォント（Noto Sans JP）・サイズ・太さを、デザイントークンから指定します。
 *
 * @param props - サイズ・太さ・色・揃え と、Text の属性
 * @returns 描画する要素
 */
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
