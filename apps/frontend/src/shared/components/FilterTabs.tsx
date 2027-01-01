/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { BADGE_TONES, type BadgeTone } from '../lib/badge-tones';
import { cx } from '../lib/cx';

/** 絞り込みの選択肢。 */
export type FilterOption<Value extends string> = {
  /** 値 */
  value: Value;
  /** 表示する名前 */
  label: string;
  /** 件数 */
  count?: number;
  /** 選んだときの色（状態のバッジと同じ色にする、無ければ白） */
  tone?: BadgeTone;
};

type FilterTabsProps<Value extends string> = {
  /** 絞り込みの名前（読み上げ用） */
  label: string;
  /** 選択肢 */
  options: readonly FilterOption<Value>[];
  /** 選んでいる値 */
  value: Value;
  /** 選んだときの処理 */
  onChange: (value: Value) => void;
};

/**
 * 一覧を状態で絞り込むタブのコンポーネントです。
 *
 * @param props - 名前・選択肢・選んでいる値・選んだときの処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function FilterTabs<Value extends string>({ label, options, value, onChange }: FilterTabsProps<Value>) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-xl bg-primary-soft/50 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cx(
            'rounded-lg px-4 py-1.5 text-sm font-medium transition-colors',
            option.value !== value && 'text-text-muted',
            option.value === value &&
              cx('font-bold shadow-control', option.tone ? BADGE_TONES[option.tone] : 'bg-surface text-primary'),
          )}
        >
          {option.label}
          {option.count !== undefined && <span className="ml-2 text-xs">{option.count}</span>}
        </button>
      ))}
    </div>
  );
}
