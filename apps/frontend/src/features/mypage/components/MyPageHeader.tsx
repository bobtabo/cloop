/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Provider } from '@cloop/shared';
import { useState } from 'react';

import { Icon } from '@/shared/components';

import type { AuthMe } from '../hooks/useMyPage';

/**
 * マイページの上部のコンポーネントです。
 * ログイン中のプロバイダーのアバターを出します（#25）。
 * アバターがないとき・読み込めないとき（Amazon・取得できない・URL の期限切れなど）は、ほかのプロバイダーのアバターで代用せず、既定のアイコンを出します。
 *
 * @param props - ログイン中のユーザー
 * @returns 描画する要素
 */
export function MyPageHeader({ me }: { me: AuthMe }) {
  // URL の期限切れなどで読み込めなかった URL（読み込めなければ既定のアイコンにする）
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const avatarUrl = me.avatar_url !== failedUrl ? me.avatar_url : null;
  return (
    <header className="mb-4 flex items-center gap-3">
      {avatarUrl ? (
        // プロバイダーの URL をそのまま出す（cloop には保存しない）ため、img 要素で出す
        <img
          src={avatarUrl}
          alt="アバター"
          onError={() => setFailedUrl(avatarUrl)}
          className="size-14 rounded-full border border-border object-cover"
        />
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
