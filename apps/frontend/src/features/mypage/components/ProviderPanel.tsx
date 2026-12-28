/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { apiErrorOf, describeApiError, networkError } from '@cloop/api';
import { Provider } from '@cloop/shared';
import { useState } from 'react';

import { isProviderAvailable, useApi, useAuthorization } from '@/features/auth';
import { ConfirmDialog, Panel, useToast } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import type { ProviderLink } from '../hooks/useMyPage';

type ProviderPanelProps = {
  providers: readonly ProviderLink[];
  /** 解除したあとの処理（読み込み直し）。 */
  onChanged: () => void;
};

const actionClass =
  'min-h-[40px] min-w-[72px] rounded-full border border-border-control bg-surface-bright px-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50';

/**
 * ログインに使うプロバイダーの連携状態と、追加・解除の操作のコンポーネントです（#25・#41）。
 * 追加は、追加するプロバイダーの認可画面へ移ります（その認証を再認証とみなします）。
 * 解除は確認のダイアログを出します。
 * 最後の 1 つは解除できず、理由の文言を出します。
 *
 * @param props - 連携状態・解除したあとの処理
 * @returns 描画する要素
 */
export function ProviderPanel({ providers, onChanged }: ProviderPanelProps) {
  const api = useApi();
  const { showToast } = useToast();
  const { pending, authorize } = useAuthorization('link', '/mypage');
  const [unlinking, setUnlinking] = useState<Provider | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * プロバイダーとの連携を解除し、読み込み直します。
   *
   * @param provider - 連携を解除するプロバイダー
   */
  const unlink = async (provider: Provider) => {
    setBusy(true);
    try {
      const response = await api.DELETE('/providers/{provider}/delete', { params: { path: { provider } } });
      setUnlinking(null);
      if (!response.data) {
        setError(describeApiError(apiErrorOf(response)).message);
        return;
      }
      setError(null);
      showToast(`${Provider.label(provider)}の連携を解除しました`);
      onChanged();
    } catch {
      setUnlinking(null);
      setError(describeApiError(networkError()).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="ログイン方法" icon="link">
      <ul className="flex flex-col">
        {providers.map((link) => {
          const label = Provider.label(link.provider);
          return (
            <li
              key={link.provider}
              className="flex min-h-[52px] items-center gap-2 border-t border-border-soft first:border-t-0"
            >
              <span className="flex-1 text-md font-bold">{label}</span>
              {link.is_current && (
                <span className="rounded-full bg-badge px-2 py-0.5 text-xs font-bold">ログイン中</span>
              )}
              <span
                className={cx(
                  'rounded-full px-2 py-0.5 text-xs font-bold',
                  link.linked ? 'bg-connected-background text-connected-text' : 'bg-surface-muted text-text-muted',
                )}
              >
                {link.linked ? '連携中' : '未連携'}
              </span>
              {link.linked ? (
                <button
                  type="button"
                  className={cx(actionClass, 'text-danger')}
                  aria-label={`${label}の連携を解除`}
                  onClick={() => setUnlinking(link.provider)}
                >
                  解除
                </button>
              ) : (
                <button
                  type="button"
                  className={actionClass}
                  aria-label={`${label}を追加`}
                  aria-busy={pending === link.provider || undefined}
                  disabled={pending !== null || !isProviderAvailable(link.provider)}
                  onClick={() => authorize(link.provider)}
                >
                  追加
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {error && (
        <p role="alert" className="pb-2 text-sm font-bold text-danger">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={unlinking !== null}
        title="連携の解除"
        message={unlinking ? `${Provider.label(unlinking)}の連携を解除しますか？` : ''}
        confirmLabel="解除する"
        busy={busy}
        onConfirm={() => unlinking && void unlink(unlinking)}
        onClose={() => setUnlinking(null)}
      />
    </Panel>
  );
}
