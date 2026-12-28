/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import * as WebBrowser from 'expo-web-browser';
import { Pressable, StyleSheet, View } from 'react-native';

import { webBaseUrl } from '@/shared/api/config';
import { AppText } from '@/shared/components';
import { colors, spacing } from '@/shared/theme';

const POLICIES = [
  { label: '利用規約', path: '/terms' },
  { label: 'プライバシーポリシー', path: '/privacy' },
] as const;

/**
 * 利用規約・プライバシーポリシーへのリンクのコンポーネントです。
 * Web アプリのページを、アプリ内のブラウザで開きます。
 *
 * @returns 描画する要素
 */
export function PolicyLinks() {
  return (
    <View style={styles.links}>
      {POLICIES.map((policy) => (
        <Pressable
          key={policy.path}
          accessibilityRole="link"
          hitSlop={8}
          onPress={() => void WebBrowser.openBrowserAsync(`${webBaseUrl}${policy.path}`)}
        >
          <AppText size="sm" color={colors.textMuted} style={styles.link}>
            {policy.label}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  links: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
  },
  link: {
    textDecorationLine: 'underline',
  },
});
