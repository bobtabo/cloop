/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { formatJapaneseDate } from '@cloop/shared';

import { cx } from '@/shared/lib/cx';

import type { SuggestionFlow, TargetDay } from '../hooks/useSuggestion';

const DAYS: { value: TargetDay; label: string }[] = [
  { value: 'today', label: '今日' },
  { value: 'tomorrow', label: '明日' },
];

/**
 * 着用予定日（今日・明日）を選ぶ欄のコンポーネントです。
 *
 * @param props - 提案の流れ
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function TargetDayField({ flow }: { flow: SuggestionFlow }) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-bold">着用予定日</legend>
      <div className="grid grid-cols-2 gap-2">
        {DAYS.map((option) => (
          <label
            key={option.value}
            className={cx(
              'flex min-h-[46px] cursor-pointer items-center justify-center rounded-full border font-bold has-focus-visible:outline-2 has-focus-visible:outline-primary',
              flow.day === option.value
                ? 'border-primary bg-primary text-text-on-primary'
                : 'border-border-control bg-surface-bright',
            )}
          >
            <input
              type="radio"
              name="target-day"
              className="sr-only"
              checked={flow.day === option.value}
              onChange={() => flow.setDay(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
      <p className="text-sm text-text-muted">{formatJapaneseDate(flow.targetDate, { weekday: true })}</p>
    </fieldset>
  );
}
