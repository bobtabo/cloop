/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { apiErrorOf, describeApiError, errorMessages, networkError } from '@cloop/api';
import { Provider } from '@cloop/shared';
import { router } from 'expo-router';

import { authorize, type AuthProvider, type useAuth } from '@/features/auth';
import { useToast } from '@/shared/components';

import type { MyPageBusy } from './useMyPage';

/** ログイン方法の操作が使う、マイページの状態と操作 */
type AccountContext = {
  busy: MyPageBusy;
  setBusy: (busy: MyPageBusy) => void;
  setDialogError: (message: string | null) => void;
  closeDialog: () => void;
  reload: () => Promise<void>;
};

/** 退会したあとに出す案内。 */
export const WITHDRAWN_MESSAGE = '退会しました。ご利用ありがとうございました。';

/**
 * ログイン方法（プロバイダーの追加・解除）・ログアウト・退会（再認証）の操作を作ります。
 *
 * @param auth - ログインの状態と操作
 * @param context - マイページの状態と操作
 * @returns 操作
 * @author satoshi.nagashiba@gmail.com
 */
export function useAccountActions(
  { api, signOut }: Pick<ReturnType<typeof useAuth>, 'api' | 'signOut'>,
  { busy, setBusy, setDialogError, closeDialog, reload }: AccountContext,
) {
  const { showToast } = useToast();

  /**
   * プロバイダーを追加します（認可画面を開き、戻ってきた認可コードで連携します）。
   *
   * @param provider - 連携するプロバイダー
   */
  const link = async (provider: AuthProvider) => {
    if (busy) return;
    setBusy('link');
    try {
      const result = await authorize(provider);
      if (result.type === 'cancelled') return;
      if (result.type === 'failed') {
        showToast(errorMessages.invalid_authorization);
        return;
      }
      const response = await api.POST('/providers/store', { body: result.authorization });
      if (!response.data) {
        showToast(describeApiError(apiErrorOf(response)).message);
        return;
      }
      showToast(`${Provider.label(provider)}を連携しました`);
      await reload();
    } catch {
      showToast(describeApiError(networkError()).message);
    } finally {
      setBusy(null);
    }
  };

  /**
   * 外部サービスとの連携を解除し、読み込み直します。
   *
   * @param provider - 外部サービス
   */
  const unlink = async (provider: AuthProvider) => {
    if (busy) return;
    setBusy('unlink');
    try {
      const response = await api.DELETE('/providers/{provider}/delete', { params: { path: { provider } } });
      if (!response.data) {
        setDialogError(describeApiError(apiErrorOf(response)).message);
        return;
      }
      closeDialog();
      showToast(`${Provider.label(provider)}の連携を解除しました`);
      await reload();
    } catch {
      setDialogError(describeApiError(networkError()).message);
    } finally {
      setBusy(null);
    }
  };

  /**
   * ログアウトし、ログイン画面へ戻ります。
   */
  const logout = async () => {
    setBusy('logout');
    // API の失敗にかかわらず、端末のユーザー ID と JWT は消える（#28）
    try {
      await signOut();
    } finally {
      // 端末の情報を消せなかったときも、ダイアログを閉じてログイン画面へ戻る
      setBusy(null);
      closeDialog();
      router.replace('/login');
    }
  };

  /**
   * 退会します。
   * 本人であることを、連携しているプロバイダーでもう一度ログインして確かめます。
   *
   * @param provider - もう一度ログインするプロバイダー
   */
  const withdraw = async (provider: AuthProvider) => {
    if (busy) return;
    setBusy('withdraw');
    setDialogError(null);
    try {
      const result = await authorize(provider);
      if (result.type === 'cancelled') return;
      if (result.type === 'failed') {
        setDialogError(errorMessages.invalid_authorization);
        return;
      }
      const response = await api.DELETE('/auth/me/delete', { body: result.authorization });
      if (!response.data) {
        setDialogError(describeApiError(apiErrorOf(response)).message);
        return;
      }
      await signOut();
      closeDialog();
      router.replace('/login');
      showToast(WITHDRAWN_MESSAGE);
    } catch {
      setDialogError(describeApiError(networkError()).message);
    } finally {
      setBusy(null);
    }
  };

  return { link, unlink, logout, withdraw };
}
