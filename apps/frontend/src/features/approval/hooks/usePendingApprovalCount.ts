/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useEffect, useState } from 'react';

import { api } from '@/shared/api';

/**
 * 利用申請中のアカウントの件数を読み込みます（Administrator だけ）。
 * 画面を移るたびに読み込み直し、承認・拒否したあとの件数を出します。
 *
 * @param enabled - 読み込むか（Administrator のときだけ true にする）
 * @param pathname - いまの画面のパス（変わったら読み込み直す）
 * @returns 利用申請中の件数（読み込む前・読み込めなかったときは 0）
 * @author satoshi.nagashiba@gmail.com
 */
export function usePendingApprovalCount(enabled: boolean, pathname: string): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    api.GET('/admin/staffs', { params: { query: { status: 'pending', page: 1, limit: 1 } } }).then(
      (response) => {
        if (active && response.data) setCount(response.data.pager.total);
      },
      // 件数は知らせるだけのため、読み込めなくても画面は止めない
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [enabled, pathname]);
  return enabled ? count : 0;
}
