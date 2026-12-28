/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Provider } from '@cloop/shared';

import { apiErrorOf, describeApiError, errorMessages, networkError } from '@cloop/api';

import { router } from 'expo-router';

import { useCallback, useRef, useState } from 'react';

import { authorize } from '../lib/authorization';
import { isProviderAvailable } from '../lib/providers';
import { authProviders } from '../types';
import { useAuth } from './AuthSessionProvider';

/** はじめてログインしたときに開く画面（利用設定の案内）。 */
export const SETUP_ROUTE = { pathname: '/mypage', params: { setup: '1' } } as const;

/**
 * ソーシャルログインの画面のロジックです。
 * 認可画面を開き、戻ってきた認可コードでログインします（#25）。
 *
 * @returns プロバイダー・ログインの操作・進んでいるプロバイダー・エラー
 */
export function useLogin() {
  const { api, signIn } = useAuth();
  const [pending, setPending] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);
  // ボタンを続けて押しても、認可画面は 1 つだけ開く
  const running = useRef(false);

  const loginWith = useCallback(
    async (provider: Provider) => {
      if (running.current) return;
      running.current = true;
      setPending(provider);
      setError(null);
      try {
        const result = await authorize(provider);
        if (result.type === 'cancelled') return;
        if (result.type === 'failed') {
          setError(errorMessages.invalid_authorization);
          return;
        }
        const response = await api.POST('/auth/login', { body: result.authorization });
        if (!response.data) {
          setError(describeApiError(apiErrorOf(response)).message);
          return;
        }
        const { user_id: userId, access_token: accessToken, is_new_user: isNewUser } = response.data;
        if (userId === undefined || !accessToken) {
          setError(errorMessages.invalid_authorization);
          return;
        }
        await signIn({ userId, accessToken });
        router.replace(isNewUser ? SETUP_ROUTE : '/home');
      } catch {
        setError(describeApiError(networkError()).message);
      } finally {
        running.current = false;
        setPending(null);
      }
    },
    [api, signIn],
  );

  return { providers: authProviders, isAvailable: isProviderAvailable, pending, error, loginWith };
}
