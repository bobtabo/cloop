/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Platform, type ViewStyle } from 'react-native';

import { colors } from './colors';

/**
 * 影のデザイントークン。
 * iOS は shadow*、Android は elevation で表す。
 */
export const shadow = {
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
    },
    default: { elevation: 2 },
  }),
  overlay: Platform.select<ViewStyle>({
    ios: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 14 },
      shadowOpacity: 0.23,
      shadowRadius: 27,
    },
    default: { elevation: 12 },
  }),
};
