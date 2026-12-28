/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Provider } from '@cloop/shared';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { ErrorState, Icon } from '@/shared/components';

import { useAuth } from '../hooks/AuthProvider';
import { useAuthorization } from '../hooks/useAuthorization';
import { PolicyLinks } from './PolicyLinks';
import { ProviderButtons } from './ProviderButtons';
import { UNAVAILABLE_MESSAGE } from './RequireAuth';

/**
 * ログイン画面の土台のコンポーネントです。
 * ログイン済みならホームへ移ります。
 * ログインが切れて戻ってきたときは案内を出します（#41）。
 * 開いたときにログインの状態を確かめられなかったら（通信の失敗・5xx）、再試行の操作を出します。
 * ログインしていなければ、ソーシャルログインのプロバイダーのボタンを出し、選んだプロバイダーの認可画面へ移ります（#25）。
 *
 * @returns 描画する要素
 */
export function LoginScreen() {
  const { status, notice, clearNotice, restore } = useAuth();
  const router = useRouter();
  // 案内は 1 回だけ出す（ログイン画面を開いたら、次に開いたときには出さない）
  const [shown] = useState(notice);
  const { pending, authorize } = useAuthorization('login', '/login');

  useEffect(() => {
    if (notice) clearNotice();
  }, [notice, clearNotice]);

  useEffect(() => {
    if (status === 'authenticated') router.replace('/home');
  }, [status, router]);

  return (
    <section className="flex flex-col items-center gap-4 pt-16 text-center">
      <span className="text-primary">
        <Icon name="closet" size={56} strokeWidth={1.6} />
      </span>
      <h1 className="text-display font-extrabold">cloop</h1>
      <p className="text-md text-text-muted">AI があなたのクローゼットから、その日の服装を提案します。</p>
      {(shown ?? notice) && (
        <p
          role="alert"
          className="w-full rounded-md border border-danger bg-surface-bright px-3 py-2 text-sm font-bold text-danger"
        >
          {shown ?? notice}
        </p>
      )}
      {status === 'unavailable' && <ErrorState message={UNAVAILABLE_MESSAGE} onRetry={() => void restore()} />}
      {status === 'unauthenticated' && (
        <ProviderButtons
          labelOf={(provider) => `${Provider.label(provider)}でログイン`}
          pending={pending}
          onSelect={authorize}
        />
      )}
      <PolicyLinks />
    </section>
  );
}
