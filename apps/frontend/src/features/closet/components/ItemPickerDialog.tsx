/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Category } from '@cloop/shared';
import { createPortal } from 'react-dom';

import { Button, Dialog, ErrorState, ItemThumb, Spinner, TextField } from '@/shared/components';

import { useCloset } from '../hooks/useCloset';
import type { PickedItem } from '../types';

type ItemPickerDialogProps = {
  open: boolean;
  title: string;
  selected: readonly PickedItem[];
  /** 選べる数の上限。 */
  max: number;
  /** 選べないアイテム（着用したい・避けたいの、もう一方で選んだもの）。 */
  excluded?: readonly PickedItem[];
  onToggle: (item: PickedItem) => void;
  onClose: () => void;
};

/**
 * クローゼットのアイテムを選ぶダイアログのコンポーネントです（提案の着用したい・避けたいアイテム、着用履歴のアイテムなど）。
 * キーワードで絞り込めます。
 *
 * @param props - 開いているか・見出し・選んだもの・上限・選べないもの・切り替えと閉じる処理
 * @returns 描画する要素
 */
export function ItemPickerDialog(props: ItemPickerDialogProps) {
  // 閉じているあいだは、クローゼットを読み込まない
  if (!props.open) return null;
  // 入力フォームの中で開いても、検索欄の Enter でフォームを送らない・フォームの押せない状態を引き継がないよう、body の直下に出す
  return createPortal(<PickerBody {...props} />, document.body);
}

/**
 * アイテムを選ぶダイアログの中身のコンポーネントです。
 * 開いているあいだだけ、クローゼットを読み込みます。
 *
 * @param props - 見出し・選んだアイテム・選べる数・除くアイテム・切り替える処理・閉じる処理
 * @returns 描画する要素
 */
function PickerBody({ title, selected, max, excluded = [], onToggle, onClose }: ItemPickerDialogProps) {
  const closet = useCloset();
  const { state } = closet;
  const full = selected.length >= max;
  return (
    <Dialog open title={title} onClose={onClose} submit={{ label: '決定', onClick: onClose, network: false }}>
      <div className="flex flex-col gap-3">
        <TextField
          label="キーワードで絞り込む"
          type="search"
          value={closet.filter.keyword}
          onChange={(event) => closet.setFilter({ ...closet.filter, keyword: event.target.value })}
        />
        <p className="text-sm text-text-muted">
          {selected.length} / {max} 件を選んでいます。
        </p>
        {state.type === 'loading' && <Spinner label="アイテムを読み込み中" />}
        {state.type === 'error' && <ErrorState message="アイテムを読み込めませんでした。" onRetry={closet.reload} />}
        {state.type === 'loaded' && state.items.length === 0 && (
          <p className="py-4 text-center text-sm text-text-muted">アイテムがありません。</p>
        )}
        {state.type === 'loaded' && state.items.length > 0 && (
          <ul aria-label="アイテム" className="flex max-h-[50vh] flex-col gap-1.5 overflow-y-auto">
            {state.items.map((item) => {
              const checked = selected.some((value) => value.id === item.id);
              const blocked = excluded.some((value) => value.id === item.id);
              return (
                <li key={item.id}>
                  <label className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-md border border-border-soft px-2 py-1.5 has-disabled:cursor-not-allowed has-disabled:opacity-50">
                    <input
                      type="checkbox"
                      className="size-5"
                      checked={checked}
                      disabled={blocked || (!checked && full)}
                      onChange={() =>
                        onToggle({ id: item.id, name: item.name, category: item.category, image_url: item.image_url })
                      }
                    />
                    <ItemThumb imageUrl={item.image_url} className="size-11" />
                    <span className="flex flex-col">
                      <span className="font-bold">{item.name}</span>
                      <span className="text-xs text-text-muted">
                        {Category.label(item.category)}
                        {blocked ? '（もう一方で選んでいます）' : ''}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        {state.type === 'loaded' && closet.moreError && (
          <p role="alert" className="text-sm font-bold text-danger">
            続きを読み込めませんでした。もう一度お試しください。
          </p>
        )}
        {state.type === 'loaded' && state.nextCursor && (
          <Button label="さらに読み込む" busy={closet.loadingMore} onClick={closet.loadMore} />
        )}
      </div>
    </Dialog>
  );
}
