/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { apiErrorOf, describeApiError, type ErrorDescription, networkError } from '@cloop/api';
import { Lifestyle, Region, TemperatureTendency } from '@cloop/shared';
import { useId, useState, type ReactNode } from 'react';

import { useApi } from '@/features/auth';
import { Button, Panel, useToast } from '@/shared/components';

import type { Settings } from '../hooks/useMyPage';

type SettingsPanelProps = {
  settings: Settings;
  /** 保存したあとの処理（読み込み直し・初回の案内の終わり）。 */
  onSaved: () => void;
  /** 最新の利用設定を読み込み直す（ほかの操作で変わっていたとき）。 */
  onReload: () => Promise<void>;
};

type Draft = Pick<Settings, 'region' | 'temperature_tendency' | 'lifestyle'>;

const selectClass = 'min-h-[46px] w-full rounded-md border border-border-control bg-input-background px-3 text-lg';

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

/**
 * 利用設定の入力欄（活動地域・体感の傾向・ライフスタイル）のコンポーネントです。
 *
 * @param props - 入力の値・変える処理
 * @returns 描画する要素
 */
function SettingsFields({ draft, onChange }: { draft: Draft; onChange: (draft: Draft) => void }) {
  return (
    <>
      <Field label="活動地域">
        {(id) => (
          <select
            id={id}
            required
            className={selectClass}
            value={draft.region ?? ''}
            onChange={(event) =>
              onChange({ ...draft, region: Region.is(event.target.value) ? event.target.value : null })
            }
          >
            <option value="" disabled>
              選んでください
            </option>
            {Region.items.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        )}
      </Field>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-sm font-bold">体感の傾向</legend>
        <div className="flex gap-2">
          {TemperatureTendency.items.map((item) => (
            <label
              key={item.code}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-md border border-border-control bg-surface-bright text-md has-checked:border-primary has-checked:bg-primary-soft has-checked:font-bold"
            >
              <input
                type="radio"
                name="temperature_tendency"
                value={item.code}
                checked={draft.temperature_tendency === item.code}
                onChange={() => onChange({ ...draft, temperature_tendency: item.code })}
              />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="ライフスタイル">
        {(id) => (
          <select
            id={id}
            className={selectClass}
            value={draft.lifestyle ?? ''}
            onChange={(event) =>
              onChange({ ...draft, lifestyle: Lifestyle.is(event.target.value) ? event.target.value : null })
            }
          >
            <option value="">未設定</option>
            {Lifestyle.items.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        )}
      </Field>
    </>
  );
}

/**
 * 見出し付きの入力欄の枠です。
 *
 * @param props - 見出し・入力欄（見出しと結び付ける id を受け取る）
 * @returns 描画する要素
 */
function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      {children(id)}
    </div>
  );
}
