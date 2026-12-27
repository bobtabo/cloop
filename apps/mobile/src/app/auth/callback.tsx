/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useEffect } from 'react';

/**
 * 認可画面からアプリのスキーム（cloop://auth/callback）で戻ったときの画面です。
 * 戻ってきた値は認証セッション（expo-web-browser）が受け取るため、ここでは元の画面に戻すだけにします。
 *
 * @returns 描画する要素
 */
export default function AuthCallbackPage() {
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);
  return null;
}
