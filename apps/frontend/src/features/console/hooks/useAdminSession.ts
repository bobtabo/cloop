/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { apiErrorOf, describeApiError, networkError } from '@cloop/api';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { api } from '@/shared/api';

import type { AdminAccount } from '../types/admin-account';

/** ログイン中のアカウントの状態と操作。 */
export type AdminSessionState = {
  /** ログイン中のアカウント（確かめている途中は null） */
  me: AdminAccount | null;
  /** ログイン中のアカウントを読み込めなかったときの文言 */
  error: string | null;
  /** ログアウトして、ログインの画面へ戻ります。 */
  logout: () => void;
};

/**
 * ログイン中のアカウントを読み込みます。
 * ログインしていなければ、ログインの画面へ戻ります。
 *
 * @returns ログイン中のアカウントの状態と操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useAdminSession(): AdminSessionState {
  const router = useRouter();
  const [me, setMe] = useState<AdminSessionState['me']>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api.GET('/admin/auth/me').then(
      (response) => {
        if (!active) return;
        if (response.data) setMe(response.data);
        else if (response.response.status === 401) router.replace('/');
        else setError(describeApiError(apiErrorOf(response)).message);
      },
      () => {
        if (active) setError(describeApiError(networkError()).message);
      },
    );
    return () => {
      active = false;
    };
  }, [router]);

  const logout = useCallback(() => {
    // ログアウトに失敗しても、クッキーの保持期間で切れるため、ログインの画面へ戻る
    void api
      .POST('/admin/auth/logout')
      .catch(() => undefined)
      .finally(() => router.replace('/'));
  }, [router]);

  return { me, error, logout };
}
