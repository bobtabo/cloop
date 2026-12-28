/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';

/**
 * アプリが前面に戻ったとき（設定のアプリなどから戻ったとき）に呼びます。
 *
 * @param onActive - 前面に戻ったときに呼ぶ処理
 * @author satoshi.nagashiba@gmail.com
 */
export function useAppActive(onActive: () => void): void {
  const handle = useEffectEvent(onActive);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') handle();
    });
    return () => subscription.remove();
  }, []);
}
