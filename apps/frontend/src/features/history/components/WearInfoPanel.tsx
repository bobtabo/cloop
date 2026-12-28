/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

'use client';

import { formatJapaneseDate, Region, Scene } from '@cloop/shared';

import { Panel } from '@/shared/components';

import type { WearRecord } from '../types';
import { DetailRow } from './DetailRow';
import { WeatherRows } from './WeatherRows';

/**
 * 着用情報と、着用日の気象のパネルのコンポーネントです。
 *
 * @param props - 着用履歴
 * @returns 描画する要素
 * @author satoshi.nagashiba@gmail.com
 */
export function WearInfoPanel({ record }: { record: WearRecord }) {
  return (
    <Panel title="着用情報・天気" icon="calendar">
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 pb-3 text-sm">
        <DetailRow label="着用日" value={formatJapaneseDate(record.worn_on, { weekday: true })} />
        <DetailRow label="活動地域" value={Region.label(record.region)} />
        <DetailRow label="着用シーン" value={record.scene ? Scene.label(record.scene) : 'なし'} />
        <WeatherRows record={record} />
      </dl>
    </Panel>
  );
}
