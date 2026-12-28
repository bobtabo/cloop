/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Scene } from '@cloop/shared';

import { useState } from 'react';

import { ItemPickerDialog, type PickedItem } from '@/features/closet';
import { Button, Dialog, IconButton, TextField } from '@/shared/components';

import { NO_WEAR_FILTER, type WearFilter } from '../types';

/** 絞り込みで選べるアイテムの数。 */
const MAX_FILTER_ITEMS = 10;

type WearFilterDialogProps = {
  open: boolean;
  filter: WearFilter;
  onApply: (filter: WearFilter) => void;
  onClose: () => void;
};

/**
 * 着用履歴の絞り込み（期間・シーン・アイテム）のダイアログのコンポーネントです。
 *
 * @param props - 開いているか・いまの条件・絞り込む処理・閉じる処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function WearFilterDialog({ open, filter, onApply, onClose }: WearFilterDialogProps) {
  if (!open) return null;
  return <FilterBody filter={filter} onApply={onApply} onClose={onClose} />;
}

/**
 * シーンの一覧で、シーンを選ぶ・外すを切り替えます。
 *
 * @param scenes - 選んでいるシーン
 * @param scene - 切り替えるシーン
 * @returns 切り替えた後のシーン
 */
const toggled = (scenes: readonly Scene[], scene: Scene) =>
  scenes.includes(scene) ? scenes.filter((value) => value !== scene) : [...scenes, scene];

/**
 * アイテムの一覧で、アイテムを選ぶ・外すを切り替えます。
 * 選べる数の上限まで選んでいたら、それ以上は足しません。
 *
 * @param items - 選んでいるアイテム
 * @param item - 切り替えるアイテム
 * @returns 切り替えた後のアイテム
 */
const toggledItem = (items: readonly PickedItem[], item: PickedItem) =>
  items.some((value) => value.id === item.id)
    ? items.filter((value) => value.id !== item.id)
    : items.length >= MAX_FILTER_ITEMS
      ? items
      : [...items, item];

/**
 * 絞り込みのダイアログの中身のコンポーネントです。
 * 開いたときの条件から始め、「絞り込む」まで一覧には反映しません。
 *
 * @param props - 絞り込みの条件・反映する処理・閉じる処理
 * @returns 描画する要素
 */
function FilterBody({ filter, onApply, onClose }: Omit<WearFilterDialogProps, 'open'>) {
  // 開いたときの条件から始め、「絞り込む」まで一覧には反映しない
  const [draft, setDraft] = useState<WearFilter>(filter);
  const [picking, setPicking] = useState(false);
  const invalidRange = draft.from !== '' && draft.to !== '' && draft.from > draft.to;
  /**
   * 着用シーンの条件を、選ぶ・外すを切り替えます。
   *
   * @param scene - 着用シーン
   */
  const toggleScene = (scene: Scene) => setDraft({ ...draft, scenes: toggled(draft.scenes, scene) });
  /**
   * アイテムの条件を、選ぶ・外すを切り替えます。
   *
   * @param item - アイテム
   */
  const toggleItem = (item: PickedItem) => setDraft({ ...draft, items: toggledItem(draft.items, item) });
  return (
    <>
      <Dialog
        open
        title="絞り込み"
        onClose={onClose}
        submit={{
          label: '絞り込む',
          icon: 'filter',
          network: false,
          disabled: invalidRange,
          /** 絞り込みの条件を反映し、ダイアログを閉じます。 */
          onClick: () => {
            onApply(draft);
            onClose();
          },
        }}
      >
        <div className="flex flex-col gap-3">
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-bold">期間</legend>
            <div className="grid grid-cols-2 gap-2">
              <TextField
                label="から"
                type="date"
                value={draft.from}
                onChange={(event) => setDraft({ ...draft, from: event.target.value })}
              />
              <TextField
                label="まで"
                type="date"
                value={draft.to}
                error={invalidRange ? '開始日より後の日付を選んでください。' : undefined}
                onChange={(event) => setDraft({ ...draft, to: event.target.value })}
              />
            </div>
          </fieldset>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-bold">着用シーン</legend>
            <div className="flex flex-wrap gap-3">
              {Scene.items.map((item) => (
                <label key={item.code} className="flex min-h-[44px] items-center gap-1.5">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={draft.scenes.includes(item.code as Scene)}
                    onChange={() => toggleScene(item.code as Scene)}
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </fieldset>
          <section aria-label="着用したアイテム" className="flex flex-col gap-1.5">
            <h3 className="text-sm font-bold">着用したアイテム（いずれかを着用）</h3>
            {draft.items.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {draft.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-1 rounded-full border border-border-control bg-surface-bright pl-3 text-sm font-bold"
                  >
                    {item.name}
                    <IconButton icon="close" label={`${item.name}を外す`} onClick={() => toggleItem(item)} />
                  </li>
                ))}
              </ul>
            )}
            <Button label="アイテムを選ぶ" icon="plus" onClick={() => setPicking(true)} />
          </section>
          <Button label="条件をクリア" onClick={() => setDraft(NO_WEAR_FILTER)} />
        </div>
      </Dialog>
      <ItemPickerDialog
        open={picking}
        title="着用したアイテム"
        selected={draft.items}
        max={MAX_FILTER_ITEMS}
        onToggle={toggleItem}
        onClose={() => setPicking(false)}
      />
    </>
  );
}
