/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Lifestyle, Region, TemperatureTendency } from '@cloop/shared';

import type { Settings } from '../hooks/useMyPage';
import { LabeledField } from './LabeledField';

/** 利用設定の入力。 */
export type Draft = Pick<Settings, 'region' | 'temperature_tendency' | 'lifestyle'>;

const selectClass = 'min-h-[46px] w-full rounded-md border border-border-control bg-input-background px-3 text-lg';

/**
 * 利用設定の入力欄（活動地域・体感の傾向・ライフスタイル）のコンポーネントです。
 *
 * @param props - 入力の値・変える処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SettingsFields({ draft, onChange }: { draft: Draft; onChange: (draft: Draft) => void }) {
  return (
    <>
      <LabeledField label="活動地域">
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
      </LabeledField>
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
      <LabeledField label="ライフスタイル">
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
      </LabeledField>
    </>
  );
}
