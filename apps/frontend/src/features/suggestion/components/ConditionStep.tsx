/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { formatJapaneseDate, Region, Scene } from '@cloop/shared';
import { useState } from 'react';

import { type RegionCode, useWeather, WeatherCard } from '@/features/weather';
import { Button, IconButton } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import { ItemPickerDialog } from '@/features/closet';

import { MAX_PICKED_ITEMS, type SuggestionFlow, type TargetDay } from '../hooks/useSuggestion';
import type { PickedItem, SceneCode } from '../types';

const DAYS: { value: TargetDay; label: string }[] = [
  { value: 'today', label: '今日' },
  { value: 'tomorrow', label: '明日' },
];

const selectClass =
  'min-h-[46px] w-full rounded-md border border-border-control bg-input-background px-3 text-lg disabled:bg-surface-muted';

/**
 * 提案の条件のコンポーネントです。
 * 着用予定日・活動地域・シーン・着用したい／避けたいアイテムを選び、その日の天気予報を出します（#2・#41）。
 *
 * @param props - 提案の流れ
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function ConditionStep({ flow }: { flow: SuggestionFlow }) {
  const weather = useWeather(flow.targetDate, flow.region);
  const [picker, setPicker] = useState<'wanted' | 'avoided' | null>(null);
  return (
    <>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          flow.suggest();
        }}
      >
        {flow.notice && (
          <p
            role="alert"
            className="rounded-md border border-danger bg-surface-bright px-3 py-2 text-sm font-bold text-danger"
          >
            {flow.notice}
          </p>
        )}
        {flow.previous && <Button label="前回の提案結果を見る" icon="refresh" onClick={flow.showPrevious} />}
        <TargetDayField flow={flow} />
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">活動地域</span>
          <select
            className={selectClass}
            value={flow.region ?? ''}
            onChange={(event) => flow.setRegion((event.target.value || null) as RegionCode | null)}
          >
            {!flow.region && <option value="">選んでください</option>}
            {Region.items.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <WeatherCard state={weather.state} onRetry={weather.reload} />
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">着用シーン（任意）</span>
          <select
            className={selectClass}
            value={flow.scene ?? ''}
            onChange={(event) => flow.setScene((event.target.value || null) as SceneCode | null)}
          >
            <option value="">指定しない</option>
            {Scene.items.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <PickedList
          title="着用したいアイテム（任意）"
          items={flow.wanted}
          onRemove={flow.toggleWanted}
          onAdd={() => setPicker('wanted')}
        />
        <PickedList
          title="避けたいアイテム（任意）"
          items={flow.avoided}
          onRemove={flow.toggleAvoided}
          onAdd={() => setPicker('avoided')}
        />
        <Button
          type="submit"
          label="提案する"
          icon="sparkle"
          variant="primary"
          size="lg"
          submit
          disabled={!flow.region}
        />
      </form>
      {/* 検索欄で Enter を押しても条件を送らないよう、フォームの外に置く */}
      <ItemPickerDialog
        open={picker !== null}
        title={picker === 'avoided' ? '避けたいアイテム' : '着用したいアイテム'}
        selected={picker === 'avoided' ? flow.avoided : flow.wanted}
        max={MAX_PICKED_ITEMS}
        excluded={picker === 'avoided' ? flow.wanted : flow.avoided}
        onToggle={picker === 'avoided' ? flow.toggleAvoided : flow.toggleWanted}
        onClose={() => setPicker(null)}
      />
    </>
  );
}

/**
 * 着用予定日（今日・明日）を選ぶ欄のコンポーネントです。
 *
 * @param props - 提案の流れ
 * @returns 描画する要素
 */
function TargetDayField({ flow }: { flow: SuggestionFlow }) {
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

type PickedListProps = {
  title: string;
  items: readonly PickedItem[];
  onRemove: (item: PickedItem) => void;
  onAdd: () => void;
};

/**
 * 選んだアイテム（着用したい・避けたい）の一覧と、選び直すボタンのコンポーネントです。
 *
 * @param props - 見出し・アイテム・外す処理・選ぶ処理
 * @returns 描画する要素
 */
function PickedList({ title, items, onRemove, onAdd }: PickedListProps) {
  return (
    <section aria-label={title} className="flex flex-col gap-1.5">
      <h2 className="text-sm font-bold">{title}</h2>
      {items.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-1 rounded-full border border-border-control bg-surface-bright pl-3 text-sm font-bold"
            >
              {item.name}
              <IconButton icon="close" label={`${item.name}を外す`} onClick={() => onRemove(item)} />
            </li>
          ))}
        </ul>
      )}
      <Button label="アイテムを選ぶ" icon="plus" onClick={onAdd} />
    </section>
  );
}
