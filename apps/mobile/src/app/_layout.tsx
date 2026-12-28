/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import {
  NotoSansJP_400Regular,
  NotoSansJP_500Medium,
  NotoSansJP_600SemiBold,
  NotoSansJP_700Bold,
  NotoSansJP_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/noto-sans-jp';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthSessionProvider, useSessionExpiry } from '@/features/auth';
import { MockStoreProvider } from '@/mocks/MockStore';
import { OfflineBanner, ToastProvider } from '@/shared/components';
import { colors } from '@/shared/theme';

SplashScreen.preventAutoHideAsync();

/**
 * アプリ全体のレイアウト（フォント・共通の状態）のコンポーネントです。
 *
 * @returns 描画する要素
 */
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    NotoSansJP_400Regular,
    NotoSansJP_500Medium,
    NotoSansJP_600SemiBold,
    NotoSansJP_700Bold,
    NotoSansJP_800ExtraBold,
  });
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <AuthSessionProvider>
        <MockStoreProvider>
          <ToastProvider>
            <StatusBar style="dark" />
            <AppStack />
            <OfflineBanner />
          </ToastProvider>
        </MockStoreProvider>
      </AuthSessionProvider>
    </SafeAreaProvider>
  );
}

/**
 * 画面の積み重ねのコンポーネントです。
 * 使っている途中でログインが切れたら、ログイン画面へ戻します。
 *
 * @returns 描画する要素
 */
function AppStack() {
  useSessionExpiry();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="index" options={{ animation: 'fade' }} />
      <Stack.Screen name="login" options={{ animation: 'fade' }} />
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
    </Stack>
  );
}
