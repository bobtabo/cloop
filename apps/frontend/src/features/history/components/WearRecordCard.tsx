/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Feeling, formatJapaneseDate, Region, Scene } from '@cloop/shared';
import Link from 'next/link';

import { ItemThumb } from '@/features/closet';
import { Icon } from '@/shared/components';

import { isEvaluated, type WearRecord } from '../types';

/** 一覧で並べる代表画像の数。 */
const THUMB_COUNT = 4;

/**
 * 着用履歴の一覧の 1 件のコンポーネントです。
 * 未評価の履歴には、文字とアイコンで印を付けます（#41、評価の催促は通知を使わない）。
 *
 * @param props - 着用履歴
 * @returns 描画する要素
 */
export function WearRecordCard({ record }: { record: WearRecord }) {
  const evaluated = isEvaluated(record);
  return (
    <Link
      href={`/history/record?id=${record.id}`}
      className="flex flex-col gap-2 rounded-xl border border-border-soft bg-surface p-3 shadow-card"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-extrabold">{formatJapaneseDate(record.worn_on, { weekday: true })}</span>
        {evaluated ? (
          <span className="flex items-center gap-1 text-sm text-text-muted">
            {record.feeling ? Feeling.label(record.feeling) : null}
            {record.satisfaction ? (
              <span
                role="img"
                className="flex items-center gap-0.5 text-star"
                aria-label={`満足度 ${record.satisfaction}`}
              >
                <Icon name="star" size={16} fill="currentColor" />
                <span aria-hidden="true">{record.satisfaction}</span>
              </span>
            ) : null}
          </span>
        ) : (
          <span className="flex items-center gap-1 rounded-full border border-primary bg-surface-bright px-2 py-0.5 text-xs font-bold text-primary">
            <Icon name="edit" size={14} />
            未評価
          </span>
        )}
      </span>
      <span className="text-sm text-text-muted">
        {Region.label(record.region)}
        {record.scene ? `・${Scene.label(record.scene)}` : ''}
      </span>
      <span className="flex items-center gap-1.5">
        {record.items.slice(0, THUMB_COUNT).map((item) => (
          <ItemThumb key={item.item_id} imageUrl={item.image_url} className="size-14" />
        ))}
        {record.items.length > THUMB_COUNT && (
          <span className="text-sm text-text-muted">ほか {record.items.length - THUMB_COUNT} 点</span>
        )}
        <span className="sr-only">{record.items.map((item) => item.item_name).join('、')}</span>
      </span>
    </Link>
  );
}
