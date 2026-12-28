/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { Category } from '@cloop/shared';
import { Dialog } from '@/shared/components';

import { ItemThumb } from '@/features/closet';

import type { SuggestedItem } from '../types';

/** アイテムを指定する再提案の種類 */
export type ItemsPattern = 'change_items' | 'keep_items';

type RegenerationItemsDialogProps = {
  /** 開いている再提案の種類（閉じているときは null） */
  pattern: ItemsPattern | null;
  /** AI が提案したコーディネートのアイテム */
  items: readonly SuggestedItem[];
  /** 選んだアイテムの ID */
  targets: readonly number[];
  onToggle: (itemId: number) => void;
  onClose: () => void;
  /** 選んだアイテムで再提案する */
  onSubmit: () => void;
};

/**
 * 再提案で変える・残すアイテムを選ぶダイアログのコンポーネントです。
 *
 * @param props - 再提案の種類・アイテム・選んだアイテム・選ぶ処理・閉じる処理・再提案する処理
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function RegenerationItemsDialog({
  pattern,
  items,
  targets,
  onToggle,
  onClose,
  onSubmit,
}: RegenerationItemsDialogProps) {
  return (
    <Dialog
      open={pattern !== null}
      title={pattern === 'keep_items' ? '残すアイテム' : '変えるアイテム'}
      onClose={onClose}
      submit={{ label: '再提案する', icon: 'sparkle', disabled: targets.length === 0, onClick: onSubmit }}
    >
      <p className="mb-2 text-sm text-text-muted">AI が提案したコーディネートのアイテムから選んでください。</p>
      <ul className="flex flex-col gap-1.5">
        {items.map((item) => (
          <li key={item.id}>
            <label className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-md border border-border-soft px-2">
              <input
                type="checkbox"
                className="size-5"
                checked={targets.includes(item.id)}
                onChange={() => onToggle(item.id)}
              />
              <ItemThumb imageUrl={item.image_url} className="size-10" />
              <span className="flex flex-col">
                <span className="text-xs text-text-muted">{Category.label(item.category)}</span>
                <span className="font-bold">{item.name}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
