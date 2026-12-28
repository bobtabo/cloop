/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Pressable, StyleSheet, View } from 'react-native';

import { mockImages } from '@/mocks/images';
import { ErrorState, Photo } from '@/shared/components';
import { colors } from '@/shared/theme';

import { UNAVAILABLE_MESSAGE, useSplash } from '../hooks/useSplash';

/**
 * 起動画面のコンポーネントです。
 * 一定時間たつと、ログインの状態に応じてホームかログイン画面に進みます（ロゴをタップすれば待たずに進みます）。
 *
 * @returns 描画する要素
 */
export function SplashScreen() {
  const splash = useSplash();

  return (
    <View style={styles.container}>
      <Pressable
        onPress={splash.start}
        accessibilityRole="button"
        accessibilityLabel="Cloopをはじめる"
        style={styles.link}
      >
        <Photo source={mockImages.mark} alt="Cloop" fit="contain" transparent style={styles.mark} />
      </Pressable>
      {splash.unavailable && (
        <View style={styles.error}>
          <ErrorState message={UNAVAILABLE_MESSAGE} onRetry={splash.retry} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  link: {
    width: '55%',
  },
  error: {
    alignSelf: 'stretch',
  },
  mark: {
    width: '100%',
    aspectRatio: 0.97,
  },
});
