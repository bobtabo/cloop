/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * 文字のデザイントークン。
 * React Native ではカスタムフォントの太さを fontWeight で切り替えられないため、太さごとにフォントを分ける。
 */
export const fontFamily = {
  regular: 'NotoSansJP_400Regular',
  medium: 'NotoSansJP_500Medium',
  semibold: 'NotoSansJP_600SemiBold',
  bold: 'NotoSansJP_700Bold',
  extrabold: 'NotoSansJP_800ExtraBold',
} as const;

export type FontWeight = keyof typeof fontFamily;

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 15,
  lg: 16,
  xl: 18,
  xxl: 22,
  title: 24,
  display: 32,
} as const;

export type FontSize = keyof typeof fontSize;
