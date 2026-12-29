/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import Link from 'next/link';

import { Emblem } from '@/shared/components';

import { GoogleLogo } from './GoogleLogo';

/**
 * 管理サイトのログインの画面のコンポーネントです。
 * ログインは Google だけで、いまは認証につながず、ボタンでホームへ進みます。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function LoginScreen() {
  return (
    <div className="flex min-h-dvh min-w-[1024px] flex-col items-center justify-center px-6 pb-24">
      <main className="flex flex-col items-center">
        <Emblem size={212} />
        <h1 className="mt-9 text-[42px] leading-none font-medium tracking-wider">Admin Console</h1>
        <Link
          href="/home"
          className="mt-[46px] flex h-14 w-[428px] items-center justify-center gap-5 rounded-xl border border-border-control bg-surface text-[22px] font-bold shadow-control transition-shadow hover:shadow-soft active:translate-y-px"
        >
          <GoogleLogo />
          Google でログイン
        </Link>
      </main>
      <footer className="fixed inset-x-0 bottom-0 pb-10 text-center text-[17px] text-text-muted">© 2026 cloop</footer>
    </div>
  );
}
