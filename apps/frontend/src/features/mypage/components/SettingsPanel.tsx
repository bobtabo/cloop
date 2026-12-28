/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { apiErrorOf, describeApiError, type ErrorDescription, networkError } from '@cloop/api';
import { useState } from 'react';

import { useApi } from '@/features/auth';
import { Button, Panel, useToast } from '@/shared/components';

import type { Settings } from '../hooks/useMyPage';
import { type Draft, SettingsFields } from './SettingsFields';

type SettingsPanelProps = {
  settings: Settings;
  /** 保存したあとの処理（読み込み直し・初回の案内の終わり）。 */
  onSaved: () => void;
  /** 最新の利用設定を読み込み直す（ほかの操作で変わっていたとき）。 */
  onReload: () => Promise<void>;
};

/**
 * 利用設定（活動地域・体感の傾向・ライフスタイル）を変えて保存するコンポーネントです（#41）。
 * 楽観排他ロックのバージョンを付けて保存します。
 * 活動地域は保存では必須です。
 *
 * @param props - いまの利用設定・保存したあとの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SettingsPanel({ settings, onSaved, onReload }: SettingsPanelProps) {
  const api = useApi();
  const { showToast } = useToast();
  const [draft, setDraft] = useState<Draft>(() => ({
    region: settings.region,
    temperature_tendency: settings.temperature_tendency,
    lifestyle: settings.lifestyle,
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorDescription | null>(null);
  const [reloading, setReloading] = useState(false);
  const changed =
    draft.region !== settings.region ||
    draft.temperature_tendency !== settings.temperature_tendency ||
    draft.lifestyle !== settings.lifestyle;

  /** 利用設定を保存します（活動地域が未設定なら、何もしません）。 */
  const save = async () => {
    const { region } = draft;
    if (!region) return;
    setBusy(true);
    setError(null);
    try {
      const response = await api.PUT('/settings/update', {
        body: { ...draft, region, version: settings.version },
      });
      if (!response.data) {
        setError(describeApiError(apiErrorOf(response)));
        return;
      }
      showToast('利用設定を保存しました');
      onSaved();
    } catch {
      setError(describeApiError(networkError()));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="利用設定" icon="settings">
      <form
        className="flex flex-col gap-4 pb-2"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <fieldset disabled={busy} className="flex flex-col gap-4">
          <SettingsFields draft={draft} onChange={setDraft} />
        </fieldset>
        {error && (
          <p role="alert" className="text-sm font-bold text-danger">
            {error.message}
          </p>
        )}
        {error?.action === 'reload' && (
          // 最新の内容（バージョン）を読み込み直す、入力欄も最新の内容に戻る
          <Button
            label="最新の内容を読み込む"
            icon="refresh"
            busy={reloading}
            onClick={() => {
              setReloading(true);
              void onReload().finally(() => setReloading(false));
            }}
          />
        )}
        <Button
          type="submit"
          label="保存する"
          variant="primary"
          submit
          busy={busy}
          disabled={!draft.region || !changed}
        />
      </form>
    </Panel>
  );
}
