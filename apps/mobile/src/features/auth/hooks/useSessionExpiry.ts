import { router } from 'expo-router';
import { useEffect } from 'react';

import { useToast } from '@/shared/components';

import { useAuth } from './AuthSessionProvider';

/**
 * 使っている途中でログインが切れたら（取り直しも拒否されたら）、ログイン画面へ戻して案内を出す（#41）。
 * アプリのルートで 1 回だけ使う。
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
