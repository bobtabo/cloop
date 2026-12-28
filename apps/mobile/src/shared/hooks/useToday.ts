/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { today } from '@cloop/shared';
import { useEffect, useState } from 'react';

import { useAppActive } from './useAppActive';

/** 日付が変わったかを確かめる間隔（ミリ秒）。 */
const CHECK_INTERVAL_MS = 60 * 1000;

/**
 * 今日の日付（日本時間、YYYY-MM-DD）を返します。
 * 画面を開いたまま日付が変わったとき・アプリが前面に戻ったときにも新しい日付にします。
 *
 * @returns 今日の日付
 * @author satoshi.nagashiba@gmail.com
 */
export function useToday(): string {
  const [value, setValue] = useState(today);
  useAppActive(() => setValue(today()));
  useEffect(() => {
    const timer = setInterval(() => setValue(today()), CHECK_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);
  return value;
}
