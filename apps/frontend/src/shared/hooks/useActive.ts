/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useEffect, useRef } from 'react';

/** 画面を開いているかの参照（閉じた後は、非同期の処理で状態を変えない）。 */
export type ActiveRef = { readonly current: boolean };

/**
 * 画面を開いているあいだ true になる参照を返します。
 * 非同期の処理が終わったときに、画面を閉じていたら状態を変えないために使います。
 *
 * @returns 画面を開いているかの参照
 * @author satoshi.nagashiba@gmail.com
 */
export function useActive(): ActiveRef {
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  return active;
}
