/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Category } from '@cloop/shared';

import { IconButton, Panel } from '@/shared/components';
import { cx } from '@/shared/lib/cx';

import { ItemThumb } from '@/features/closet';

import type { SuggestionFlow } from '../hooks/useSuggestion';

/**
 * カテゴリー別のアイテム候補のコンポーネントです。
 * 候補を選ぶと同じカテゴリーのアイテムと入れ替え、カテゴリーごとに候補を出し直せます。
 *
 * @param props - 提案の流れ
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function CandidatePanel({ flow }: { flow: SuggestionFlow }) {
  const busy = flow.working !== null;
  return (
    <Panel title="アイテム候補" icon="shirt">
      <p className="pb-2 text-xs text-text-muted">
        候補を選ぶと、同じカテゴリーのアイテムと入れ替えます。選択中のアイテムをもう一度選ぶと外します。
      </p>
      <div className="flex flex-col gap-3 pb-3">
        {flow.set?.latest.candidates.map((group) => (
          <section key={group.category} aria-label={`${Category.label(group.category)}の候補`}>
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold">{Category.label(group.category)}</h3>
              <IconButton
                icon="refresh"
                label={`${Category.label(group.category)}の候補を出し直す`}
                disabled={busy}
                onClick={() => flow.regenerate({ pattern: 'category', category: group.category })}
              />
            </div>
            <ul className="grid grid-cols-3 gap-2">
              {group.items.map((item) => {
                const selected = flow.items.some((value) => value.id === item.id);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      disabled={busy}
                      onClick={() => flow.toggleCandidate(item)}
                      className={cx(
                        'flex w-full flex-col items-center gap-1 rounded-md border-2 p-1 text-xs',
                        selected ? 'border-primary font-bold' : 'border-transparent',
                      )}
                    >
                      <ItemThumb imageUrl={item.image_url} className="aspect-square w-full" />
                      <span className="line-clamp-1">{item.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </Panel>
  );
}
