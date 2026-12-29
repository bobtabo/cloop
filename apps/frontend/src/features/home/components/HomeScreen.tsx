/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { useAdminAccount } from '@/features/console';

/**
 * 管理サイトのホームの画面のコンポーネントです。
 * 利用申請中のアカウントには、承認を待っていることを知らせます。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function HomeScreen() {
  const account = useAdminAccount();
  return (
    <>
      <h1 className="text-[44px] leading-none font-bold tracking-wide">ホーム</h1>
      {account.status === 'pending' ? (
        <section className="mt-[70px] max-w-[760px] rounded-2xl border border-border bg-surface p-10 shadow-soft">
          <p className="text-[30px] leading-none font-medium">利用申請中です。</p>
          <p className="mt-6 text-xl leading-relaxed text-text-muted">
            管理者（Administrator）が利用を承認すると、業務のメニューが使えるようになります。
            承認されたら、画面を読み込み直してください。
          </p>
        </section>
      ) : (
        <p className="mt-[70px] text-[30px] leading-none font-medium">おかえりなさい。</p>
      )}
    </>
  );
}
