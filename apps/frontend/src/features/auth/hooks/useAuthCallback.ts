/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { apiErrorOf, describeApiError, errorMessages, networkError } from '@cloop/api';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { api } from '@/shared/api';

import { completeAuthorization } from '../lib/authorization';

/**
 * Google の認可画面から戻ってきたら、管理者としてログインし、ホームへ移ります。
 * キャンセルしたら、ログインの画面へ戻ります。
 *
 * @returns ログインできなかったときの文言（処理中・成功は null）
 * @author satoshi.nagashiba@gmail.com
 */
export function useAuthCallback(): string | null {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  // 戻ってきた値は 1 回しか使えないため、2 回処理しない
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const result = completeAuthorization(new URLSearchParams(window.location.search));
    if (result.type === 'cancelled') {
      router.replace('/');
      return;
    }
    /**
     * 管理者としてログインし、ホームへ移ります。
     *
     * @returns ログインできなかったときの文言（できたら null）
     */
    const run = async (): Promise<string | null> => {
      if (result.type === 'failed') return errorMessages.invalid_authorization;
      const response = await api.POST('/admin/auth/login', { body: result.authorization });
      if (!response.data) return describeApiError(apiErrorOf(response)).message;
      router.replace('/home');
      return null;
    };
    void run()
      .catch(() => describeApiError(networkError()).message)
      .then((message) => {
        if (message !== null) setError(message);
      });
  }, [router]);

  return error;
}
