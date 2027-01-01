/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Provider, Region } from '@cloop/shared';
import { X } from 'lucide-react';

import { BUTTON_SECONDARY } from '@/shared/lib/ui-styles';

import { MOCK_USER_LOGS } from '../lib/mock-users';
import type { UserRow } from '../types/user-row';
import { UserOperationLogList } from './UserOperationLogList';
import { UserStatusBadge } from './UserStatusBadge';
import { UserSuspendForm } from './UserSuspendForm';

type UserDetailPanelProps = {
  /** 利用者 */
  user: UserRow;
  /** 操作したときの文言 */
  notice: string | null;
  /** 閉じるときの処理 */
  onClose: () => void;
  /** 利用を停止するときの処理 */
  onSuspend: (reason: string) => void;
  /** 利用の停止を解除するときの処理 */
  onResume: () => void;
};

/**
 * 利用者の詳細を、画面の右に重ねて出すコンポーネントです。
 * クローゼット・着用履歴は、利用者のプライバシーのため出しません。
 *
 * @param props - 利用者・文言・閉じる・停止・解除の処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function UserDetailPanel({ user, notice, onClose, onSuspend, onResume }: UserDetailPanelProps) {
  const fields: [string, string][] = [
    ['利用者 ID', String(user.id)],
    ['ログイン', Provider.label(user.provider)],
    ['地域', Region.label(user.region)],
    ['登録日時', user.registeredAt],
    ['最後に使った日時', user.lastActiveAt],
  ];
  return (
    <div className="fixed inset-0 z-20 flex justify-end bg-primary/20" onClick={onClose}>
      <aside
        role="dialog"
        aria-label={`${user.nickname} さんの詳細`}
        onClick={(event) => event.stopPropagation()}
        className="h-full w-[560px] overflow-y-auto bg-background px-10 py-10 shadow-soft"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-text-muted">利用者の詳細</p>
            <h2 className="mt-2 text-2xl font-bold">{user.nickname}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="閉じる" className="rounded-lg p-2 hover:bg-primary-soft">
            <X className="size-6" />
          </button>
        </div>
        {notice && (
          <p role="status" className="mt-6 text-base">
            {notice}
          </p>
        )}
        <dl className="mt-8 grid grid-cols-[160px_1fr] gap-y-3 text-base">
          {fields.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-text-muted">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <dt className="text-text-muted">利用状態</dt>
          <dd>
            <UserStatusBadge status={user.status} />
          </dd>
        </dl>
        <section className="mt-10 border-t border-border pt-8">
          <h3 className="text-lg font-bold">利用停止</h3>
          {user.suspension ? (
            <div className="mt-4 rounded-xl bg-red-50 p-5 text-base">
              <p>{user.suspension.reason}</p>
              <p className="mt-2 text-sm text-text-muted">
                {user.suspension.at}・{user.suspension.by}
              </p>
              <button type="button" onClick={onResume} className={`${BUTTON_SECONDARY} mt-4`}>
                停止を解除する
              </button>
            </div>
          ) : (
            <UserSuspendForm onSuspend={onSuspend} />
          )}
        </section>
        <UserOperationLogList logs={MOCK_USER_LOGS[user.id] ?? []} />
      </aside>
    </div>
  );
}
