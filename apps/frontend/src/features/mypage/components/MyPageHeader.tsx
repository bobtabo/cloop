/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Provider } from '@cloop/shared';

import { Icon } from '@/shared/components';

import type { AuthMe } from '../hooks/useMyPage';

/**
 * マイページの上部のコンポーネントです。ログイン中のプロバイダーのアバターを出します（#25）。
 *
 * アバターがないとき（Amazon・取得できないとき）は、ほかのプロバイダーのアバターで代用せず、既定のアイコンを出します。
 *
 * @param props - ログイン中のユーザー
 * @returns 描画する要素
 */
export function MyPageHeader({ me }: { me: AuthMe }) {
  return (
    <header className="mb-4 flex items-center gap-3">
      {me.avatar_url ? (
        // プロバイダーの URL をそのまま出す（cloop には保存しない）ため、img 要素で出す
        <img src={me.avatar_url} alt="アバター" className="size-14 rounded-full border border-border object-cover" />
      ) : (
        <span
          role="img"
          aria-label="アバター"
          className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary"
        >
          <Icon name="profile" size={32} />
        </span>
      )}
      <div>
        <h1 className="text-title font-extrabold">マイページ</h1>
        <p className="text-sm text-text-muted">{Provider.label(me.login_provider)}でログイン中</p>
      </div>
    </header>
  );
}
