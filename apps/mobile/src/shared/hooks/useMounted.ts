/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { useCallback, useEffect, useRef } from 'react';

/**
 * 画面を開いているかを返す関数を返します。
 * 非同期の処理が終わったときに、画面を閉じていたら状態を変えないために使います。
 *
 * @returns 画面を開いていれば true を返す関数
 * @author satoshi.nagashiba@gmail.com
 */
export function useMounted(): () => boolean {
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return useCallback(() => mounted.current, []);
}
