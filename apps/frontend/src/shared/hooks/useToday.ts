/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { today } from '@cloop/shared';
import { useEffect, useState } from 'react';

/** 日付が変わったかを確かめる間隔（ミリ秒）。 */
const CHECK_INTERVAL_MS = 60 * 1000;

/**
 * 今日の日付（日本時間）を返します。
 * 画面を開いたまま日付が変わったり、画面に戻ってきたりしたら、新しい日付にします。
 *
 * @returns 今日の日付（YYYY-MM-DD）
 */
export function useToday(): string {
  const [value, setValue] = useState(today);
  useEffect(() => {
    /** 今日の日付を、いまの日付にします。 */
    const update = () => setValue(today());
    const timer = setInterval(update, CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return value;
}
