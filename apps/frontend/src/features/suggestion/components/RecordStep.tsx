/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { fieldErrorMessageOf } from '@cloop/api';
import { Category, Feeling, formatJapaneseDate, Region, Scene } from '@cloop/shared';

import { Button, Icon, TextField } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import type { SuggestionFlow } from '../hooks/useSuggestion';
import type { FeelingCode } from '../types';

/** メモの上限の文字数。 */
const MEMO_MAX_LENGTH = 1000;

/**
 * 提案結果からの着用履歴の登録のコンポーネントです。着用日・活動地域・シーン・アイテムは提案のものを使い、評価（任意）を入力します（#41）。
 *
 * @param props - 提案の流れ
 * @returns 描画する要素
 */
export function RecordStep({ flow }: { flow: SuggestionFlow }) {
  const { set, record } = flow;
  if (!set) return null;
  const memoError = flow.recordErrors.find((error) => error.field === 'memo');
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        flow.submitRecord();
      }}
    >
      <section aria-label="着用した服装" className="flex flex-col gap-1.5 rounded-xl bg-surface p-3 shadow-card">
        <p className="flex items-center gap-2 text-sm">
          <Icon name="calendar" size={18} />
          {formatJapaneseDate(set.condition.target_date, { weekday: true })}
        </p>
        <p className="flex items-center gap-2 text-sm">
          <Icon name="pin" size={18} />
          {Region.label(set.condition.region ?? set.weather.region)}
          {set.condition.scene ? `・${Scene.label(set.condition.scene)}` : ''}
        </p>
        <ul className="mt-1 flex flex-col gap-0.5">
          {flow.items.map((item) => (
            <li key={item.id} className="text-sm">
              <span className="text-text-muted">{Category.label(item.category)}：</span>
              <span className="font-bold">{item.name}</span>
            </li>
          ))}
        </ul>
      </section>
      <fieldset disabled={flow.recording} className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-bold">暑さ／寒さに対する評価（任意）</legend>
        <div className="grid grid-cols-5 gap-1">
          {Feeling.items.map((item) => (
            <Choice
              key={item.code}
              name="feeling"
              label={item.label}
              checked={record.feeling === item.code}
              onChange={() =>
                flow.setRecord({ ...record, feeling: record.feeling === item.code ? null : (item.code as FeelingCode) })
              }
            />
          ))}
        </div>
      </fieldset>
      <fieldset disabled={flow.recording} className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-bold">満足度（任意）</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <label
              key={value}
              className="cursor-pointer rounded-full p-1.5 has-focus-visible:outline-2 has-focus-visible:outline-primary"
            >
              <input
                type="radio"
                name="satisfaction"
                className="sr-only"
                aria-label={`星 ${value}`}
                checked={record.satisfaction === value}
                onChange={() => flow.setRecord({ ...record, satisfaction: value })}
                // 選択中の星をもう一度押すと、未入力に戻す（任意の項目のため）
                onClick={
                  record.satisfaction === value ? () => flow.setRecord({ ...record, satisfaction: null }) : undefined
                }
              />
              <Icon
                name="star"
                size={32}
                className={cx(
                  record.satisfaction !== null && value <= record.satisfaction ? 'text-star' : 'text-star-empty',
                )}
                fill={record.satisfaction !== null && value <= record.satisfaction ? 'currentColor' : 'none'}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <TextField
        label="メモ（任意）"
        multiline
        rows={4}
        placeholder="気づいたことをメモ…"
        value={record.memo}
        disabled={flow.recording}
        error={memoError ? fieldErrorMessageOf(memoError.code) : undefined}
        maxLength={MEMO_MAX_LENGTH}
        hint={`${record.memo.length} / ${MEMO_MAX_LENGTH} 文字`}
        onChange={(event) => flow.setRecord({ ...record, memo: event.target.value })}
      />
      {flow.recordError && (
        <p role="alert" className="text-sm font-bold text-danger">
          {flow.recordError.message}
        </p>
      )}
      <Button type="submit" label="登録する" variant="primary" size="lg" submit busy={flow.recording} />
    </form>
  );
}

type ChoiceProps = { name: string; label: string; checked: boolean; onChange: () => void };

function Choice({ name, label, checked, onChange }: ChoiceProps) {
  return (
    <label
      className={cx(
        'flex min-h-[56px] cursor-pointer items-center justify-center rounded-md border px-1 text-center text-xs font-bold has-focus-visible:outline-2 has-focus-visible:outline-primary',
        checked ? 'border-primary bg-primary text-text-on-primary' : 'border-border-control bg-surface-bright',
      )}
    >
      <input
        type="radio"
        name={name}
        className="sr-only"
        checked={checked}
        onChange={onChange}
        onClick={checked ? onChange : undefined}
      />
      {label}
    </label>
  );
}
