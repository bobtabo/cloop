/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Send } from 'lucide-react';
import Link from 'next/link';

import { PageHeader, StatusBadge } from '@/shared/components';
import { BUTTON_PRIMARY, TABLE, TABLE_HEAD, TD, TH, TR } from '@/shared/lib/ui-styles';

import { useDebugStaffRegister } from '../hooks/useDebugStaffRegister';

/**
 * 日時を、表示の形（HH:mm:ss）にします。
 *
 * @param value - API の日時（ISO 8601）
 * @returns 表示の形の時刻
 */
const timeOf = (value: string): string => value.slice(11, 19);

/**
 * 管理サイトのデバッグの、Slack の利用承認を試す画面のコンポーネントです。
 * ダミーのアカウントで利用申請し、Slack の利用承認を試します。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function DebugSlackScreen() {
  const { accounts, busy, error, register } = useDebugStaffRegister();
  return (
    <>
      <PageHeader
        title="Slack 通知"
        description="ローカルで、Slack の利用承認を試します。ボタンを押すたびに、ダミーの Google アカウントで利用申請し、Slack に通知します。"
      />
      <section className="mt-10 max-w-[760px] rounded-2xl border border-border bg-surface p-10 shadow-soft">
        <h2 className="text-xl font-bold">ダミーのアカウントで利用申請</h2>
        <p className="mt-4 text-base text-text-muted">
          Google の認証結果をダミーにして、Guest（利用申請中）としてアカウントを登録します。 承認・拒否は、Slack
          の通知か
          <Link href="/approvals" className="mx-1 font-bold text-primary hover:underline">
            利用申請
          </Link>
          の画面でします。
        </p>
        <button type="button" onClick={() => void register()} disabled={busy} className={`${BUTTON_PRIMARY} mt-6`}>
          <Send className="size-5" aria-hidden />
          利用申請する
        </button>
        <div aria-live="polite" className="mt-4 min-h-7 text-base">
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
        </div>
      </section>
      {accounts.length > 0 && (
        <table className={`${TABLE} mt-8 max-w-[1100px]`}>
          <caption className="mb-3 text-left text-lg font-bold">この画面で登録したアカウント</caption>
          <thead className={TABLE_HEAD}>
            <tr>
              <th className={TH}>名前</th>
              <th className={TH}>メールアドレス</th>
              <th className={TH}>登録</th>
              <th className={TH}>利用状態</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => (
              <tr key={account.id} className={TR}>
                <td className={TD}>{account.name}</td>
                <td className={TD}>{account.email}</td>
                <td className={TD}>{timeOf(account.created_at)}</td>
                <td className={TD}>
                  <StatusBadge tone="amber">利用申請中</StatusBadge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
