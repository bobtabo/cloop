/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import type { components } from '@cloop/api';
import { formatSlashDate } from '@cloop/shared';

import { TABLE_HEAD } from '@/shared/lib/ui-styles';

import { useApprovals } from '../hooks/useApprovals';

/** ボタンの見た目。 */
const BUTTON =
  'rounded-lg px-5 py-2 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50';

/**
 * 日本時間の日時（ISO 8601）を、画面に出す形（例：2026/06/01 09:00）にします。
 *
 * @param value - 日本時間の日時
 * @returns 画面に出す日時
 */
const formatDateTime = (value: string): string => `${formatSlashDate(value.slice(0, 10))} ${value.slice(11, 16)}`;

/**
 * 利用申請（管理サイトのアカウントの承認・拒否）の画面のコンポーネントです。
 *
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ApprovalScreen() {
  const { accounts, pager, error, notice, busyId, goTo, decide } = useApprovals();
  const reject = (account: components['schemas']['Staff']) => {
    // 拒否したアカウントはログインできなくなるため、確かめてから拒否する
    // Slack の通知の確認と同じ文言にする
    const message = `${account.name ?? account.email} さんの利用申請を拒否しますか？\n拒否したアカウントは、管理サイトにログインできなくなります。`;
    if (window.confirm(message)) {
      void decide(account, 'rejected');
    }
  };
  return (
    <>
      <p className="text-sm font-medium text-text-muted">アカウント管理</p>
      <h1 className="mt-3 text-[34px] leading-none font-bold tracking-wide">利用申請</h1>
      <p className="mt-8 text-base text-text-muted">
        承認すると、オペレーターとして業務のメニューが使えるようになります。Slack の通知からも承認・拒否できます。
      </p>
      <div aria-live="polite" className="mt-6 min-h-7 text-base">
        {notice && <p role="status">{notice}</p>}
        {error && (
          <p role="alert" className="text-red-700">
            {error}
          </p>
        )}
      </div>
      {accounts === null ? (
        !error && <p className="mt-6 text-base text-text-muted">読み込んでいます…</p>
      ) : accounts.length === 0 ? (
        <p className="mt-6 text-base text-text-muted">利用申請はありません。</p>
      ) : (
        <table className="mt-6 w-full max-w-[1100px] border-collapse rounded-2xl bg-surface text-left text-base shadow-soft">
          <thead className={TABLE_HEAD}>
            <tr>
              <th className="px-6 py-4 font-medium">名前</th>
              <th className="px-6 py-4 font-medium">メールアドレス</th>
              <th className="px-6 py-4 font-medium">申請日時</th>
              <th className="px-6 py-4 font-medium">
                <span className="sr-only">操作</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => (
              <tr key={account.id} className="border-b border-border last:border-b-0">
                <td className="px-6 py-4">{account.name ?? '（名前なし）'}</td>
                <td className="px-6 py-4">{account.email}</td>
                <td className="px-6 py-4">{formatDateTime(account.created_at)}</td>
                <td className="px-6 py-4">
                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => void decide(account, 'approved')}
                      aria-label={`${account.name ?? account.email} さんを承認`}
                      className={`${BUTTON} bg-[#007a5a] text-white hover:bg-[#148567]`}
                    >
                      承認
                    </button>
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => reject(account)}
                      aria-label={`${account.name ?? account.email} さんを拒否`}
                      className={`${BUTTON} bg-[#e01e5a] text-white hover:bg-[#e23067]`}
                    >
                      拒否
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {pager && pager.last_page > 1 && (
        <nav aria-label="ページ" className="mt-6 flex items-center gap-4 text-base">
          <button
            type="button"
            disabled={pager.current_page <= 1}
            onClick={() => goTo(pager.current_page - 1)}
            className={`${BUTTON} border border-border-control bg-surface`}
          >
            前へ
          </button>
          <span>
            {pager.current_page} / {pager.last_page}
          </span>
          <button
            type="button"
            disabled={pager.current_page >= pager.last_page}
            onClick={() => goTo(pager.current_page + 1)}
            className={`${BUTTON} border border-border-control bg-surface`}
          >
            次へ
          </button>
        </nav>
      )}
    </>
  );
}
