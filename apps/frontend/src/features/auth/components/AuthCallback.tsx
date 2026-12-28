/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { apiErrorOf, describeApiError, errorMessages, networkError } from '@cloop/api';
import { Provider } from '@cloop/shared';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Button, ErrorState, Spinner, useToast } from '@/shared/components';

import { useAuth } from '../hooks/AuthProvider';
import { type AuthorizationResult, completeAuthorization } from '../lib/authorization';

/** 最初のログインのあとに開く、マイページの利用設定（活動地域の案内付き）。 */
export const SETUP_PATH = '/mypage?setup=1';

type View = { type: 'working' } | { type: 'error'; message: string; returnTo: string } | { type: 'withdrawn' };

/** 処理の結果（エラーなら、その文言）。 */
type Outcome = { ok: true } | { ok: false; message: string };

/**
 * ソーシャルログインの認可画面から戻ったときの画面のコンポーネントです（#25）。
 * 覚えておいた state と照らし合わせてから、目的ごとに API を呼びます。
 * キャンセルしたときはエラーにせず、元の画面へ戻ります。
 * - ログイン：ログインし、初回登録なら利用設定へ、そうでなければホームへ移ります
 * - プロバイダーの追加：連携し、マイページへ戻ります
 * - 退会：再認証の結果で退会し、完了を出してからログイン画面へ進めます
 *
 * @returns 描画する要素
 */
export function AuthCallback() {
  const { status, api, signIn, signOut } = useAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const [view, setView] = useState<View>({ type: 'working' });
  // 戻ってきた値は 1 回しか使えないため、2 回処理しない
  const started = useRef(false);

  useEffect(() => {
    // 開いたときのログインの状態の確認が終わってから進める（確認の結果でログインの状態を上書きしないように）
    if (status === 'restoring' || started.current) return;
    started.current = true;
    const result: AuthorizationResult = completeAuthorization(new URLSearchParams(window.location.search));
    if (result.type === 'cancelled') {
      router.replace(result.pending.returnTo);
      return;
    }
    const returnTo = result.pending?.returnTo ?? '/login';

    /**
     * 認可の結果で、ログイン・連携・退会を行います。
     *
     * @returns 結果（失敗のときは、出す文言）
     */
    const run = async (): Promise<Outcome> => {
      if (result.type === 'failed') return { ok: false, message: errorMessages.invalid_authorization };
      const { pending, authorization } = result;
      if (pending.purpose === 'login') {
        const response = await api.POST('/auth/login', { body: authorization });
        if (!response.data) return failure(response);
        await signIn();
        router.replace(response.data.is_new_user ? SETUP_PATH : '/home');
        return { ok: true };
      }
      if (pending.purpose === 'link') {
        const response = await api.POST('/providers/store', { body: authorization });
        if (!response.data) return failure(response);
        showToast(`${Provider.label(pending.provider)}を連携しました`);
        router.replace('/mypage');
        return { ok: true };
      }
      if (pending.purpose !== 'withdraw') return { ok: false, message: errorMessages.invalid_authorization };
      const response = await api.DELETE('/auth/me/delete', { body: authorization });
      if (!response.data) return failure(response);
      // クッキーはサーバーが消しているため、この端末のログインの状態だけを終える
      await signOut();
      setView({ type: 'withdrawn' });
      return { ok: true };
    };

    void run()
      .catch((): Outcome => ({ ok: false, message: describeApiError(networkError()).message }))
      .then((outcome) => {
        if (!outcome.ok) setView({ type: 'error', message: outcome.message, returnTo });
      });
  }, [status, api, signIn, signOut, router, showToast]);

  if (view.type === 'withdrawn') {
    return (
      <section className="flex flex-col items-center gap-4 pt-16 text-center">
        <h1 className="text-title font-extrabold">退会しました</h1>
        <p className="text-md text-text-muted">ご利用ありがとうございました。</p>
        <Button label="ログイン画面へ" variant="primary" onClick={() => router.replace('/login')} />
      </section>
    );
  }
  if (view.type === 'error') {
    return (
      <>
        <ErrorState message={view.message} />
        <Button label="戻る" icon="back" onClick={() => router.replace(view.returnTo)} />
      </>
    );
  }
  return (
    <div className="flex justify-center py-16">
      <Spinner label="処理中" />
    </div>
  );
}

/**
 * API の失敗を、画面に出す文言にします。
 *
 * @param result - openapi-fetch の結果
 * @returns 失敗の結果
 */
function failure(result: { error?: unknown; response: Response }): Outcome {
  return { ok: false, message: describeApiError(apiErrorOf(result)).message };
}
