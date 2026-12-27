/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * コーディネート提案のモック（AI の代わり）。
 * 本来は生成 AI が分析・選定・組み合わせ・提案理由の生成を行う（#2 §1）。ここでは UI の確認用に、
 * クローゼットのアイテムから決まった規則で選ぶ。避けたいアイテムは含めず、着用したいアイテムは優先する（#2 §2.4）。
 */
import { Scene } from '@cloop/shared';

import { itemCategories, type Item, type ItemCategory } from '@/features/closet/types';
import type { CandidateGroup, Forecast, Proposal, SuggestionConditions, SuggestionDay } from '@/features/outfit/types';

import { mockWeather } from './data';

/** 対象日の天気予報（モック） */
export const mockForecasts: Record<SuggestionDay, Forecast> = {
  today: { condition: 'sunny', highCelsius: mockWeather.highCelsius, lowCelsius: mockWeather.lowCelsius },
  tomorrow: { condition: 'cloudy', highCelsius: 14, lowCelsius: 7 },
};

/** 1 カテゴリに表示する候補の数 */
const CANDIDATES_PER_CATEGORY = 3;
/** 全身コーディネートの提案数 */
const PROPOSAL_COUNT = 3;

/**
 * 提案に使えるアイテムを返します（避けたいアイテムを除き、着用したいアイテムを先頭にします）。
 *
 * @param conditions - 提案条件
 * @param items - すべてのアイテム
 * @returns 提案に使えるアイテム
 */
const usableItems = (conditions: SuggestionConditions, items: Item[]) =>
  items
    .filter((item) => !conditions.avoidItemIds.includes(item.id))
    .sort((a, b) => Number(conditions.wantItemIds.includes(b.id)) - Number(conditions.wantItemIds.includes(a.id)));

/**
 * 配列を、offset だけずらして回します。
 *
 * @param values - 配列
 * @param offset - ずらす数
 * @returns 回した配列
 */
const rotate = <T>(values: T[], offset: number) =>
  values.length === 0 ? values : values.map((_, index) => values[(index + offset) % values.length]);

/**
 * アウターが要る気温かを判定します。
 *
 * @param forecast - 予報
 * @returns 要るなら true
 */
const needsOuter = (forecast: Forecast) => forecast.highCelsius <= 18;

/**
 * アイテム候補を提案します。
 *
 * @param conditions - 提案条件
 * @param items - すべてのアイテム
 * @param rounds - カテゴリーごとの出し直しの回数
 * @returns カテゴリーごとの候補
 */
export function proposeCandidates(
  conditions: SuggestionConditions,
  items: Item[],
  rounds: Partial<Record<ItemCategory, number>>,
): CandidateGroup[] {
  const usable = usableItems(conditions, items);
  return itemCategories
    .map((category) => {
      const inCategory = usable.filter((item) => item.category === category);
      // 着用したいアイテムは出し直しても先頭に残す
      const wanted = inCategory.filter((item) => conditions.wantItemIds.includes(item.id));
      const others = rotate(
        inCategory.filter((item) => !wanted.includes(item)),
        rounds[category] ?? 0,
      );
      return { category, items: [...wanted, ...others].slice(0, CANDIDATES_PER_CATEGORY) };
    })
    .filter((group) => group.items.length > 0);
}

/**
 * 組み合わせを作ります。variant ごとに別のアイテムを選びます。
 *
 * @param conditions - 提案条件
 * @param items - すべてのアイテム
 * @param variant - 組み合わせの番号
 * @returns 組み合わせのアイテム
 */
function composeOutfit(conditions: SuggestionConditions, items: Item[], variant: number): Item[] {
  const usable = usableItems(conditions, items);
  const forecast = mockForecasts[conditions.day];
  const pick = (category: ItemCategory) => {
    const inCategory = usable.filter((item) => item.category === category);
    const wanted = inCategory.find((item) => conditions.wantItemIds.includes(item.id));
    return wanted ?? inCategory[variant % Math.max(1, inCategory.length)];
  };
  const categories: ItemCategory[] = [
    'tops',
    'bottoms',
    ...(needsOuter(forecast) ? (['outer'] as const) : []),
    'shoes',
  ];
  return categories.flatMap((category) => {
    const item = pick(category);
    return item ? [item] : [];
  });
}

/**
 * 提案のポイントを作ります。
 *
 * @param conditions - 提案条件
 * @param outfit - 組み合わせのアイテム
 * @returns ポイントの一覧
 */
const proposalPoints = (conditions: SuggestionConditions, outfit: Item[]) => {
  const forecast = mockForecasts[conditions.day];
  const hasOuter = outfit.some((item) => item.category === 'outer');
  return [
    '気温に適したバランス',
    hasOuter && forecast.highCelsius - forecast.lowCelsius >= 7
      ? '朝晩の冷え込みに対応できるレイヤード'
      : '動きやすく過ごしやすい組み合わせ',
    `${Scene.label(conditions.scene)}に合ったきれいめカジュアル`,
  ];
};

/**
 * 全身コーディネートを提案します。
 *
 * @param conditions - 提案条件
 * @param items - すべてのアイテム
 * @param round - 全体の再提案の回数
 * @returns 提案の一覧
 */
export function proposeOutfits(conditions: SuggestionConditions, items: Item[], round = 0): Proposal[] {
  return Array.from({ length: PROPOSAL_COUNT }, (_, index) => {
    // 3 件ずつ進めると候補が 3 件のカテゴリで同じ組み合わせに戻るため、回ごとに 1 つずらす
    const outfit = composeOutfit(conditions, items, round * (PROPOSAL_COUNT + 1) + index);
    return { id: `proposal-${round}-${index}`, items: outfit, points: proposalPoints(conditions, outfit) };
  });
}

/**
 * 提案理由（#2 §2.4。気象条件・朝晩の気温差・着用シーン）を作ります。
 *
 * @param conditions - 提案条件
 * @param outfit - 組み合わせのアイテム
 * @returns 提案理由
 */
export function suggestionReason(conditions: SuggestionConditions, outfit: Item[]) {
  const forecast = mockForecasts[conditions.day];
  const outer = outfit.find((item) => item.category === 'outer');
  const coldMorning = forecast.highCelsius - forecast.lowCelsius >= 7;
  return [
    `最高気温 ${forecast.highCelsius}°C・最低気温 ${forecast.lowCelsius}°C。`,
    coldMorning ? '朝晩は冷え込むため、' : '日中の気温に合わせて、',
    outer ? `${outer.name}を合わせたコーディネートです。` : '軽やかなコーディネートです。',
    `${Scene.label(conditions.scene)}のシーンでも違和感のない組み合わせにまとめました。`,
  ].join('');
}

/**
 * 指定したアイテムを、同じカテゴリーの別のアイテムに変えます（特定のアイテムを変更した再提案）。
 *
 * 変えられるアイテムが無いカテゴリーは、そのまま残します。
 *
 * @param conditions - 提案条件
 * @param items - すべてのアイテム
 * @param outfit - 組み合わせのアイテム
 * @param changeIds - 変えるアイテムの ID
 * @returns 変えた組み合わせ
 */
export function replaceItems(conditions: SuggestionConditions, items: Item[], outfit: Item[], changeIds: string[]) {
  const usable = usableItems(conditions, items);
  return outfit.map((current) => {
    if (!changeIds.includes(current.id)) return current;
    const alternatives = usable.filter(
      (item) => item.category === current.category && !outfit.some((worn) => worn.id === item.id),
    );
    return alternatives[0] ?? current;
  });
}
