/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Item } from '@/features/closet/types';
import { toDateString, weekdayOf } from '@/features/history/types/date';
import {
  wearFeelings,
  type WearFeeling,
  type WearRecord,
  type WeatherCondition,
  type WornItem,
} from '@/features/history/types';

import { mockItems } from './data';

/**
 * モックの着用履歴。2026 年 1 月〜12 月 20 日の約 6 割の日に、季節に合わせたアイテムを着た記録を作る。
 * 乱数は固定の種から作るため、毎回同じ履歴になる。
 */

/** モックの履歴の最終日 */
const LAST_DATE = { year: 2026, month: 12, day: 20 };

/** 月ごとの最高／最低気温の目安（東京） */
const highs = [10, 11, 14, 20, 24, 27, 31, 32, 28, 22, 17, 12];
const lows = [2, 3, 6, 11, 16, 20, 24, 25, 22, 16, 10, 5];

/** 気温ごとのアイテムの組み合わせ（アイテムの id） */
const wardrobe = {
  cold: { tops: ['knit', 'cardigan'], outers: ['coat'], bottoms: ['denim', 'skirt'] },
  mild: { tops: ['shirt', 'cardigan', 'knit'], outers: [], bottoms: ['denim', 'pants', 'skirt'] },
  hot: { tops: ['shirt'], outers: [], bottoms: ['pants', 'skirt', 'denim'] },
} as const;

const memos = [
  '朝は寒かったが、日中は暑かった',
  '風が強く、羽織りがあって助かった',
  '雨で足元が濡れた',
  '室内が暑かった',
];

/**
 * 線形合同法の乱数（0 以上 1 未満）を返す関数を作ります。
 *
 * @param seed - 乱数の種
 * @returns 乱数を返す関数
 */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/**
 * アイテムを、着用したアイテムにします。
 *
 * @param item - アイテム
 * @returns 着用したアイテム
 */
const toWornItem = (item: Item): WornItem => ({
  id: item.id,
  name: item.name,
  category: item.category,
  image: item.image,
});

/**
 * モックの着用履歴を作ります（決まった種の乱数で、毎回同じ内容にします）。
 *
 * @returns 着用履歴の一覧
 */
function buildMockWearHistory(): WearRecord[] {
  const random = createRandom(20260101);
  const pick = <T>(values: readonly T[]) => values[Math.floor(random() * values.length)];
  const itemsById = new Map(mockItems.map((item) => [item.id, item]));
  const records: WearRecord[] = [];

  for (let month = 1; month <= LAST_DATE.month; month++) {
    const lastDay =
      month === LAST_DATE.month ? LAST_DATE.day : new Date(Date.UTC(LAST_DATE.year, month, 0)).getUTCDate();
    for (let day = 1; day <= lastDay; day++) {
      if (random() > 0.6) continue;
      const date = toDateString(LAST_DATE.year, month, day);
      const high = highs[month - 1] + Math.round(random() * 6 - 3);
      const low = lows[month - 1] + Math.round(random() * 4 - 2);
      const kind = high <= 14 ? 'cold' : high >= 25 ? 'hot' : 'mild';
      const set = wardrobe[kind];

      const ids: string[] = [pick(set.tops), pick(set.bottoms)];
      if (random() < 0.6) ids.push('shoes');
      if (set.outers.length > 0 && random() < 0.8) ids.splice(1, 0, pick(set.outers));
      if (random() < 0.4) ids.push('bag');

      const roll = random();
      const condition: WeatherCondition =
        month <= 2 && roll < 0.05 ? 'snowy' : roll < 0.55 ? 'sunny' : roll < 0.85 ? 'cloudy' : 'rainy';

      // 体感評価は「ちょうど良かった」を中心に、夏は暑い側・冬は寒い側に寄せる
      const lean = kind === 'hot' ? -1 : kind === 'cold' ? 1 : 0;
      const offset = Math.round((random() - 0.5) * 2.2) + (random() < 0.3 ? lean : 0);
      const feeling: WearFeeling = wearFeelings[Math.min(4, Math.max(0, 2 + offset))];

      const weekday = weekdayOf(date);
      records.push({
        id: `wear-${date}`,
        date,
        items: ids.flatMap((id) => {
          const item = itemsById.get(id);
          return item ? [toWornItem(item)] : [];
        }),
        area: 'tokyo',
        scene: weekday === 0 || weekday === 6 ? pick(['holiday', 'outing'] as const) : 'work',
        weather: { condition, highCelsius: high, lowCelsius: Math.min(low, high - 3) },
        feeling,
        satisfaction: pick([3, 4, 5] as const),
        memo: random() < 0.1 ? pick(memos) : undefined,
      });
    }
  }

  // 直近の 2 件は、評価を後日登録する前の状態にする（#3 §3）
  records.slice(-2).forEach((record) => {
    record.feeling = undefined;
    record.satisfaction = undefined;
  });

  return records.reverse();
}

/** モックの着用履歴（新しい順） */
export const mockWearHistory = buildMockWearHistory();
