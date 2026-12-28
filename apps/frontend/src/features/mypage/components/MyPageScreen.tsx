/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { describeApiError } from '@cloop/api';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { PolicyLinks } from '@/features/auth';
import { Button, ErrorState, Spinner } from '@/shared/components';

import { useMyPage } from '../hooks/useMyPage';
import { AccountPanel } from './AccountPanel';
import { MyPageHeader } from './MyPageHeader';
import { ProviderPanel } from './ProviderPanel';
import { SettingsPanel } from './SettingsPanel';

/**
 * マイページのコンポーネントです（#41）。
 * 上から、ユーザー・利用設定・ログイン方法・ログアウトと退会・規約のリンクを並べます。
 * 最初のログインのあと（`?setup=1`）は、活動地域の設定を案内します。
 * 保存するか「あとで設定する」でホームへ進みます。
 *
 * @returns 描画する要素
 */
export function MyPageScreen() {
  const { state, reload } = useMyPage();
  const router = useRouter();
  const setup = useSearchParams().get('setup') === '1';
  const [retrying, setRetrying] = useState(false);

  if (state.type === 'loading') {
    return (
      <div className="flex justify-center py-16">
        <Spinner label="読み込み中" />
      </div>
    );
  }
  if (state.type === 'error') {
    return (
      <ErrorState
        message={describeApiError(state.error).message}
        retrying={retrying}
        onRetry={() => {
          setRetrying(true);
          void reload().finally(() => setRetrying(false));
        }}
      />
    );
  }

  const { me, settings, providers } = state.data;
  return (
    <>
      <MyPageHeader me={me} />
      {setup && (
        <section
          aria-label="はじめての設定"
          className="mb-2.5 flex flex-col gap-2 rounded-lg border border-primary-soft-border bg-primary-soft px-3 py-3"
        >
          <p className="text-md font-bold">ようこそ。服装の提案に使う活動地域を設定してください。</p>
          <Button label="あとで設定する" onClick={() => router.replace('/home')} />
        </section>
      )}
      <SettingsPanel
        key={settings.version}
        settings={settings}
        onSaved={() => {
          if (setup) router.replace('/home');
          else void reload();
        }}
        onReload={reload}
      />
      <ProviderPanel providers={providers} onChanged={() => void reload()} />
      <AccountPanel linkedProviders={providers.filter((link) => link.linked).map((link) => link.provider)} />
      <PolicyLinks />
    </>
  );
}
