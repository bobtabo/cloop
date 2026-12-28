/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category, Color } from '@cloop/shared';

import { Button, Icon } from '@/shared/components';

import { MAX_REGISTER_ITEMS } from '../hooks/useRegistration';
import type { DetectedItem } from '../types';

type SelectStepProps = {
  detected: readonly DetectedItem[];
  selected: readonly number[];
  onToggle: (index: number) => void;
  onNext: () => void;
};

/**
 * 登録対象の選択のコンポーネントです。
 * 検出したアイテムから、登録するものを選びます（はじめはすべて選んだ状態、#41）。
 *
 * @param props - 検出したアイテム・選んだもの・切り替えと次へ進む処理
 * @returns 描画する要素
 */
export function SelectStep({ detected, selected, onToggle, onNext }: SelectStepProps) {
  return (
    <>
      <p className="mb-3 text-md">{detected.length} 件の服が見つかりました。登録するものを選んでください。</p>
      {detected.length > MAX_REGISTER_ITEMS && (
        <p className="mb-3 text-sm font-bold">
          一度に登録できるのは {MAX_REGISTER_ITEMS} 件までです。残りは、登録したあとに続けて登録してください。
        </p>
      )}
      <ul aria-label="見つかった服" className="mb-3 flex flex-col gap-2">
        {detected.map((item, index) => (
          <li key={index}>
            <label className="flex min-h-[72px] cursor-pointer items-center gap-3 rounded-lg border border-border-soft bg-surface px-3 py-2 shadow-card has-checked:border-primary">
              <input
                type="checkbox"
                className="size-5"
                checked={selected.includes(index)}
                disabled={!selected.includes(index) && selected.length >= MAX_REGISTER_ITEMS}
                onChange={() => onToggle(index)}
              />
              {item.image_urls?.[0] ? (
                <img src={item.image_urls[0]} alt="" className="size-14 rounded-md bg-photo-background object-cover" />
              ) : (
                <span className="flex size-14 items-center justify-center rounded-md bg-photo-background">
                  <Icon name="shirt" />
                </span>
              )}
              <span className="flex flex-col">
                <span className="text-md font-bold">{item.name}</span>
                <span className="text-sm text-text-muted">
                  {Category.label(item.category)}
                  {item.color ? ` ・ ${Color.label(item.color)}` : ''}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <Button
        label={`${selected.length} 件の情報を確認する`}
        variant="primary"
        size="lg"
        disabled={selected.length === 0}
        onClick={onNext}
      />
    </>
  );
}
