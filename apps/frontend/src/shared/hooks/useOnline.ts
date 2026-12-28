/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useSyncExternalStore } from 'react';

/**
 * 通信の状態の変化を購読します。
 *
 * @param onChange - 変化したときの処理
 * @returns 購読をやめる関数
 */
const subscribe = (onChange: () => void) => {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
};

/**
 * 通信できる状態か（ブラウザの navigator.onLine）を返します。
 * 切れたら false、つながったら true に戻ります（#41）。
 * 静的に書き出すときは、オンラインとみなします。
 *
 * @returns 通信できれば true
 */
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}
