/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Emblem } from '@/shared/components';

import { useGoogleLogin } from '../hooks/useGoogleLogin';
import { GoogleLogo } from './GoogleLogo';

/**
 * 管理サイトのログインの画面のコンポーネントです。
 * ログインは Google だけで、ボタンで Google の認可画面へ移ります。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function LoginScreen() {
  const { pending, unavailable, login } = useGoogleLogin();
  return (
    <div className="flex min-h-dvh min-w-[1024px] flex-col items-center justify-center px-6 pb-24">
      <main className="flex flex-col items-center">
        <Emblem size={212} />
        <h1 className="mt-9 text-[42px] leading-none font-medium tracking-wider">Admin Console</h1>
        <button
          type="button"
          onClick={login}
          disabled={pending || unavailable}
          className="mt-[46px] flex h-14 w-[428px] items-center justify-center gap-5 rounded-xl border border-border-control bg-surface text-[22px] font-bold shadow-control transition-shadow hover:shadow-soft active:translate-y-px disabled:opacity-60 disabled:hover:shadow-control"
        >
          <GoogleLogo />
          Google でログイン
        </button>
        {unavailable && (
          <p className="mt-4 text-base text-text-muted">Google のクライアント ID が設定されていません。</p>
        )}
      </main>
      <footer className="fixed inset-x-0 bottom-0 pb-10 text-center text-[17px] text-text-muted">© 2026 cloop</footer>
    </div>
  );
}
