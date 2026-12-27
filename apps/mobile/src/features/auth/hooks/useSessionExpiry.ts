/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { router } from 'expo-router';
import { useEffect } from 'react';

import { useToast } from '@/shared/components';

import { useAuth } from './AuthSessionProvider';

/**
 * 使っている途中でログインが切れたら、ログイン画面へ戻して案内を出します（#41）。
 *
 * アプリのルートで 1 回だけ使います。
 */
export function useSessionExpiry() {
  const { notice, clearNotice } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    if (!notice) return;
    router.replace('/login');
    showToast(notice);
    clearNotice();
  }, [notice, clearNotice, showToast]);
}
