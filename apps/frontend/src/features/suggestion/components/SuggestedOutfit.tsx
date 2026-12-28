/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { ItemThumb } from '@/shared/components';
import { Category } from '@cloop/shared';
import { useId } from 'react';

import { cx } from '@/shared/lib/cx';

import type { SuggestionFlow } from '../hooks/useSuggestion';

/**
 * 全身コーディネートの案（案の切り替えのタブと、選んだ案のアイテム）のコンポーネントです。
 * 候補から入れ替えたときは、提案に戻せます。
 *
 * @param props - 提案の流れ
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function SuggestedOutfit({ flow }: { flow: SuggestionFlow }) {
  const ids = useId();
  const tabbed = flow.outfits.length > 1;
  return (
    <>
      {tabbed && (
        <div role="tablist" aria-label="コーディネートの案" className="flex gap-1.5">
          {flow.outfits.map((_, index) => (
            <button
              key={index}
              id={`${ids}-tab-${index}`}
              type="button"
              role="tab"
              aria-controls={`${ids}-panel`}
              aria-selected={flow.outfitIndex === index}
              onClick={() => flow.selectOutfit(index)}
              className={cx(
                'min-h-[44px] flex-1 rounded-full border font-bold',
                flow.outfitIndex === index
                  ? 'border-primary bg-primary text-text-on-primary'
                  : 'border-border-control bg-surface-bright',
              )}
            >
              案 {index + 1}
            </button>
          ))}
        </div>
      )}
      <section
        id={`${ids}-panel`}
        aria-label="コーディネート"
        {...(tabbed ? { role: 'tabpanel', 'aria-describedby': `${ids}-tab-${flow.outfitIndex}` } : {})}
        className="rounded-xl bg-surface p-3 shadow-card"
      >
        {flow.customized && (
          <p className="mb-2 flex items-center justify-between">
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-text-on-primary">
              入れ替えあり
            </span>
            <button
              type="button"
              className="min-h-[44px] px-2 text-sm font-bold text-primary"
              onClick={flow.resetCustom}
            >
              提案に戻す
            </button>
          </p>
        )}
        <ul className="grid grid-cols-2 gap-2">
          {flow.items.map((item) => (
            <li key={item.id} className="flex items-center gap-2">
              <ItemThumb imageUrl={item.image_url} className="size-14" />
              <span className="flex flex-col">
                <span className="text-xs text-text-muted">{Category.label(item.category)}</span>
                <span className="text-sm font-bold">{item.name}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
