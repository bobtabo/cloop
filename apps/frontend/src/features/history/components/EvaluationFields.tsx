/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type FieldError, fieldErrorMessageOf } from '@cloop/api';
import { Feeling } from '@cloop/shared';

import { Icon, TextField } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import { type EvaluationForm, MEMO_MAX_LENGTH } from '../types';

type EvaluationFieldsProps = {
  value: EvaluationForm;
  disabled?: boolean;
  /** 項目のエラー（メモの長さなど）。 */
  errors?: readonly FieldError[];
  onChange: (value: EvaluationForm) => void;
};

/**
 * 着用時の評価（暑さ／寒さ・満足度・メモ、どれも任意）の入力欄のコンポーネントです（#3 §3.2）。
 * 選択中の評価・星をもう一度押すと、未入力に戻します。
 *
 * @param props - 入力の値・押せないか・項目のエラー・変える処理
 * @returns 描画する要素
 */
export function EvaluationFields({ value, disabled, errors = [], onChange }: EvaluationFieldsProps) {
  const memoError = errors.find((error) => error.field === 'memo');
  return (
    <>
      <fieldset disabled={disabled} className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-bold">暑さ／寒さに対する評価（任意）</legend>
        <div className="grid grid-cols-5 gap-1">
          {Feeling.items.map((item) => (
            <Choice
              key={item.code}
              name="feeling"
              label={item.label}
              checked={value.feeling === item.code}
              onChange={() =>
                onChange({ ...value, feeling: value.feeling === item.code ? null : (item.code as Feeling) })
              }
            />
          ))}
        </div>
      </fieldset>
      <fieldset disabled={disabled} className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-bold">満足度（任意）</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <label
              key={star}
              className="cursor-pointer rounded-full p-1.5 has-focus-visible:outline-2 has-focus-visible:outline-primary"
            >
              <input
                type="radio"
                name="satisfaction"
                className="sr-only"
                aria-label={`星 ${star}`}
                checked={value.satisfaction === star}
                onChange={() => onChange({ ...value, satisfaction: star })}
                // 選択中の星をもう一度押すと、未入力に戻す（任意の項目のため）
                onClick={value.satisfaction === star ? () => onChange({ ...value, satisfaction: null }) : undefined}
              />
              <Icon
                name="star"
                size={32}
                className={cx(
                  value.satisfaction !== null && star <= value.satisfaction ? 'text-star' : 'text-star-empty',
                )}
                fill={value.satisfaction !== null && star <= value.satisfaction ? 'currentColor' : 'none'}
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
        value={value.memo}
        disabled={disabled}
        error={memoError ? fieldErrorMessageOf(memoError.code) : undefined}
        maxLength={MEMO_MAX_LENGTH}
        hint={`${value.memo.length} / ${MEMO_MAX_LENGTH} 文字`}
        onChange={(event) => onChange({ ...value, memo: event.target.value })}
      />
    </>
  );
}

type ChoiceProps = { name: string; label: string; checked: boolean; onChange: () => void };

/**
 * 評価の選択肢の 1 つのコンポーネントです。
 *
 * @param props - 名前・表示名・選んでいるか・選ぶ処理
 * @returns 描画する要素
 */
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
