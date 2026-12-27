/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/shared/components';
import { radius } from '@/shared/theme';

import type { AuthProvider } from '../types';

type ProviderIconProps = {
  provider: AuthProvider;
  size?: number;
};

/**
 * ソーシャルログインのプロバイダーのアイコンのコンポーネントです（Figma Make の簡易表現を再現します）。
 *
 * 正式なロゴは、各プロバイダーのブランドガイドラインに従って実装時に差し替えます。
 *
 * @param props - プロバイダー・大きさ
 * @returns 描画する要素
 */
export function ProviderIcon({ provider, size = 26 }: ProviderIconProps) {
  if (provider === 'google') {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48" accessible={false}>
        <Path
          fill="#4285f4"
          d="M44 24c0-1.4-.1-2.7-.4-4H24v8h11.2a9.5 9.5 0 0 1-4.1 6.2l6.6 5.1C41.6 35.7 44 30.4 44 24z"
        />
        <Path
          fill="#34a853"
          d="M24 44c5.6 0 10.3-1.8 13.7-4.7L31 34.2a12.6 12.6 0 0 1-18.7-6.6l-6.8 5.3A20 20 0 0 0 24 44z"
        />
        <Path fill="#fbbc05" d="M12.3 27.6a12 12 0 0 1 0-7.2l-6.8-5.3a20 20 0 0 0 0 17.8z" />
        <Path
          fill="#ea4335"
          d="M24 12c3 0 5.7 1 7.8 3.1l5.9-5.9A19.5 19.5 0 0 0 24 4 20 20 0 0 0 5.5 15.1l6.8 5.3A12 12 0 0 1 24 12z"
        />
      </Svg>
    );
  }

  const brand = brands[provider];
  return (
    <View
      style={[styles.badge, { width: size, height: size }, brand.circle && { backgroundColor: brand.background }]}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <AppText weight="extrabold" color={brand.color} style={{ fontSize: size * brand.scale, lineHeight: size }}>
        {brand.label}
      </AppText>
      {provider === 'amazon' && <View style={[styles.smile, { width: size * 0.75 }]} />}
    </View>
  );
}

const brands = {
  line: { label: 'LINE', color: '#ffffff', background: '#008735', circle: true, scale: 0.38 },
  amazon: { label: 'a', color: '#171717', background: 'transparent', circle: false, scale: 1 },
} as const;

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  smile: {
    position: 'absolute',
    bottom: 1,
    height: 6,
    borderBottomWidth: 2,
    borderColor: '#e87a00',
    borderRadius: radius.full,
  },
});
