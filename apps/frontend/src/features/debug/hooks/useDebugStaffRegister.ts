/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { apiErrorOf, type components, describeApiError, networkError } from '@cloop/api';
import { useState } from 'react';

import { api } from '@/shared/api';

/** ダミーのアカウントの利用申請の状態と操作。 */
export type DebugStaffRegisterState = {
  /** この画面で登録したアカウント（新しい順） */
  accounts: components['schemas']['Staff'][];
  /** 登録している途中か */
  busy: boolean;
  /** 失敗したときの文言 */
  error: string | null;
  /** ダミーのアカウントで利用申請します。 */
  register: () => Promise<void>;
};

/**
 * ダミーのアカウントで利用申請し、この画面で登録したアカウントを持ちます。
 *
 * @returns ダミーのアカウントの利用申請の状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useDebugStaffRegister(): DebugStaffRegisterState {
  const [accounts, setAccounts] = useState<components['schemas']['Staff'][]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /**
   * ダミーのアカウントで利用申請し、登録したアカウントを一覧の先頭に足します。
   *
   * @returns 終わったら解決する Promise
   */
  const register = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await api.POST('/admin/debug/staffs/store');
      const account = response.data;
      if (account) setAccounts((current) => [account, ...current]);
      else setError(describeApiError(apiErrorOf(response)).message);
    } catch {
      setError(describeApiError(networkError()).message);
    } finally {
      setBusy(false);
    }
  };
  return { accounts, busy, error, register };
}
