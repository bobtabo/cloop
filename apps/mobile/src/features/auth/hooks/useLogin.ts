/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Provider } from '@cloop/shared';
import { router } from 'expo-router';

import { useMockStore } from '@/mocks/MockStore';
import { useToast } from '@/shared/components';

import { authProviders, type AuthProvider } from '../types';

/**
 * ログイン画面のロジックです。デモのため外部認証は行わず、選んだプロバイダーでログイン済みにします。
 *
 * @returns 画面の状態と操作
 */
export function useLogin() {
  const { login } = useMockStore();
  const { showToast } = useToast();

  const loginWith = (provider: AuthProvider) => {
    login(provider);
    router.replace('/home');
    showToast(`${Provider.label(provider)}のデモでログインしました`);
  };

  return { providers: authProviders, loginWith };
}
