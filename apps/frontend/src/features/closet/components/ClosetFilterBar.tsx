/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Category } from '@cloop/shared';

import { Icon } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import type { ClosetFilter } from '../types';

type ClosetFilterBarProps = {
  filter: ClosetFilter;
  onChange: (filter: ClosetFilter) => void;
};

const chipClass =
  'min-h-[40px] shrink-0 rounded-full border px-3 text-sm font-bold aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-text-on-primary';

/**
 * クローゼットの絞り込み（キーワード・カテゴリー・お気に入り）のコンポーネントです（#41）。
 *
 * @param props - いまの絞り込み・変えたときの処理
 * @returns 描画する要素
 */
export function ClosetFilterBar({ filter, onChange }: ClosetFilterBarProps) {
  /**
   * カテゴリーの絞り込みを、選ぶ・外すを切り替えます。
   *
   * @param category - カテゴリー
   */
  const toggleCategory = (category: Category) =>
    onChange({
      ...filter,
      categories: filter.categories.includes(category)
        ? filter.categories.filter((value) => value !== category)
        : [...filter.categories, category],
    });

  return (
    <div className="mb-3 flex flex-col gap-2">
      <label className="flex min-h-[46px] items-center gap-2 rounded-full border border-border-control bg-input-background px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
        <Icon name="search" size={20} />
        <input
          type="search"
          aria-label="キーワードで探す"
          placeholder="アイテム名・ブランドなど"
          maxLength={100}
          value={filter.keyword}
          onChange={(event) => onChange({ ...filter, keyword: event.target.value })}
          // フォーカスの枠は、外側（label）の focus-within で出す
          className="min-w-0 flex-1 bg-transparent text-lg outline-none"
        />
      </label>
      <div role="group" aria-label="絞り込み" className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          aria-pressed={filter.categories.length === 0}
          className={cx(chipClass, 'border-border-control bg-surface-bright')}
          onClick={() => onChange({ ...filter, categories: [] })}
        >
          すべて
        </button>
        {Category.items.map((item) => (
          <button
            key={item.code}
            type="button"
            aria-pressed={filter.categories.includes(item.code)}
            className={cx(chipClass, 'border-border-control bg-surface-bright')}
            onClick={() => toggleCategory(item.code)}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={filter.favoriteOnly}
          className={cx(chipClass, 'flex items-center gap-1 border-border-control bg-surface-bright')}
          onClick={() => onChange({ ...filter, favoriteOnly: !filter.favoriteOnly })}
        >
          <Icon name="heart" size={16} />
          お気に入り
        </button>
      </div>
    </div>
  );
}
