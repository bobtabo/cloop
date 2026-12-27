/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category } from '@cloop/shared';
import { describe, expect, it } from 'vitest';

import { InvalidAiOutputError } from '../../../src/errors/invalid-ai-output-error';
import {
  isRegenerationTargetOf,
  parseSuggestion,
  regenerationTargets,
  replaceCandidates,
  type SuggestedItem,
  type Suggestion,
  type SuggestionRules,
  toSuggestion,
  toSuggestionSetDetail,
} from '../../../src/domain/suggestion';

const categories = new Map<number, Category>([
  [1, 'tops'],
  [2, 'bottoms'],
  [3, 'outer'],
  [4, 'shoes'],
  [5, 'tops'],
]);

const rules = (overrides: Partial<SuggestionRules> = {}): SuggestionRules => ({
  items: categories,
  excluded: new Set(),
  required: new Set(),
  requireOutfits: true,
  ...overrides,
});

const item = (id: number): SuggestedItem => ({
  id,
  name: `アイテム ${id}`,
  category: categories.get(id)!,
  imageKey: `items/1/${id}.jpg`,
});

const suggestion = (): Suggestion => ({
  outfits: [
    { items: [item(1), item(2)], reason: '理由 0' },
    { items: [item(5), item(2), item(3)], reason: '理由 1' },
  ],
  candidates: [
    { category: 'tops', items: [item(1), item(5)] },
    { category: 'bottoms', items: [item(2)] },
  ],
});

describe('parseSuggestion', () => {
  it('AI の応答を、アイテム ID だけの提案にする（候補はカテゴリーの順に、重なりを除く）', () => {
    const plan = parseSuggestion(
      {
        outfits: [{ item_ids: [1, 2, 2], reason: ' 暖かい日に合います。 ' }],
        candidates: [
          { category: 'bottoms', item_ids: [2] },
          { category: 'tops', item_ids: [1, 5, 1] },
        ],
      },
      rules(),
    );
    expect(plan).toEqual({
      outfits: [{ itemIds: [1, 2], reason: '暖かい日に合います。' }],
      candidates: [
        { category: 'tops', itemIds: [1, 5] },
        { category: 'bottoms', itemIds: [2] },
      ],
    });
  });

  it('使えない・除外の・残すアイテムを含まない案を除き、候補からも使えない・カテゴリーの違うアイテムを除く', () => {
    const plan = parseSuggestion(
      {
        outfits: [
          { item_ids: [1, 99], reason: '存在しないアイテム' },
          { item_ids: [3, 2], reason: '除外のアイテム' },
          { item_ids: [5, 2], reason: '残すアイテムがない' },
          { item_ids: [1, 2, 4], reason: '使える案' },
        ],
        candidates: [{ category: 'tops', item_ids: [1, 2, 3, 99] }],
      },
      rules({ excluded: new Set([3]), required: new Set([1]) }),
    );
    expect(plan.outfits).toEqual([{ itemIds: [1, 2, 4], reason: '使える案' }]);
    expect(plan.candidates).toEqual([{ category: 'tops', itemIds: [1] }]);
  });

  it('使える案が 1 つもなければ、生成し直す（InvalidAiOutputError）', () => {
    expect(() => parseSuggestion({ outfits: [{ item_ids: [99], reason: 'x' }], candidates: [] }, rules())).toThrow(
      InvalidAiOutputError,
    );
  });

  it('カテゴリーの出し直しでは、案がなくても候補を返す', () => {
    expect(
      parseSuggestion(
        { outfits: [], candidates: [{ category: 'tops', item_ids: [5] }] },
        rules({ requireOutfits: false }),
      ),
    ).toEqual({ outfits: [], candidates: [{ category: 'tops', itemIds: [5] }] });
  });

  it.each([
    ['配列がない', {}],
    ['提案理由がない', { outfits: [{ item_ids: [1] }], candidates: [] }],
    ['ID が整数でない', { outfits: [{ item_ids: ['1'], reason: 'x' }], candidates: [] }],
    [
      'カテゴリーが区分値でない',
      { outfits: [{ item_ids: [1], reason: 'x' }], candidates: [{ category: 'hat', item_ids: [] }] },
    ],
  ])('形が違えば、生成し直す（%s）', (_, output) => {
    expect(() => parseSuggestion(output, rules())).toThrow(InvalidAiOutputError);
  });

  it('案と候補の数を上限までにする', () => {
    const plan = parseSuggestion(
      {
        outfits: Array.from({ length: 5 }, (_, index) => ({ item_ids: [1], reason: `理由 ${index}` })),
        candidates: [{ category: 'tops', item_ids: [1, 5] }],
      },
      rules(),
    );
    expect(plan.outfits).toHaveLength(3);
  });
});

describe('toSuggestion', () => {
  it('アイテムの名前・カテゴリー・代表画像を付け、一覧にないアイテムを含む案・候補を除く', () => {
    const items = new Map([1, 2, 5].map((id) => [id, item(id)]));
    expect(
      toSuggestion(
        {
          outfits: [
            { itemIds: [1, 2], reason: '残る' },
            { itemIds: [3, 2], reason: '除く' },
          ],
          candidates: [
            { category: 'tops', itemIds: [1, 3] },
            { category: 'outer', itemIds: [3] },
          ],
        },
        items,
      ),
    ).toEqual({
      outfits: [{ items: [item(1), item(2)], reason: '残る' }],
      candidates: [{ category: 'tops', items: [item(1)] }],
    });
  });
});

describe('再提案', () => {
  it('対象の案・アイテムが直前の提案結果にあるかを確かめる', () => {
    const latest = suggestion();
    expect(isRegenerationTargetOf(latest, { pattern: 'all' })).toBe(true);
    expect(isRegenerationTargetOf(latest, { pattern: 'category', category: 'shoes' })).toBe(true);
    expect(isRegenerationTargetOf(latest, { pattern: 'keep_items', outfitIndex: 1, itemIds: [3] })).toBe(true);
    expect(isRegenerationTargetOf(latest, { pattern: 'change_items', outfitIndex: 0, itemIds: [3] })).toBe(false);
    expect(isRegenerationTargetOf(latest, { pattern: 'change_items', outfitIndex: 2, itemIds: [1] })).toBe(false);
  });

  it('変えるアイテムは含めてはいけないアイテムに、残すアイテムは必ず含めるアイテムにする', () => {
    expect(regenerationTargets({ pattern: 'change_items', outfitIndex: 0, itemIds: [1] })).toEqual({
      changed: [1],
      kept: [],
    });
    expect(regenerationTargets({ pattern: 'keep_items', outfitIndex: 0, itemIds: [2] })).toEqual({
      changed: [],
      kept: [2],
    });
    expect(regenerationTargets({ pattern: 'all' })).toEqual({ changed: [], kept: [] });
  });

  it('カテゴリーの出し直しは、そのカテゴリーの候補だけを替え、案とほかのカテゴリーは直前のままにする', () => {
    const previous = suggestion();
    const regenerated: Suggestion = {
      outfits: [{ items: [item(4)], reason: '使わない' }],
      candidates: [
        { category: 'tops', items: [item(5)] },
        { category: 'shoes', items: [item(4)] },
      ],
    };
    expect(replaceCandidates(previous, regenerated, 'tops')).toEqual({
      outfits: previous.outfits,
      candidates: [
        { category: 'tops', items: [item(5)] },
        { category: 'bottoms', items: [item(2)] },
      ],
    });
  });
});

describe('toSuggestionSetDetail', () => {
  it('代表画像を署名付き URL にする（同じ画像は 1 回だけ署名する）', async () => {
    const signed: string[] = [];
    const detail = await toSuggestionSetDetail(
      {
        suggestionId: 'job-1',
        condition: { targetDate: '2026-12-27', region: 'tokyo', scene: null, wantedItemIds: [], avoidedItemIds: [] },
        weather: {
          region: 'tokyo',
          date: '2026-12-27',
          weatherCondition: 'sunny',
          highCelsius: 10,
          lowCelsius: 2,
          precipitationProbability: 0,
          humidityPercent: 40,
          windSpeedMps: 3,
        },
        initial: suggestion(),
        latest: { outfits: [], candidates: [{ category: 'outer', items: [{ ...item(3), imageKey: null }] }] },
      },
      (key) => {
        signed.push(key);
        return Promise.resolve(`https://cdn.example.test/${key}`);
      },
    );
    expect(detail.initial.outfits[0]!.items[0]).toEqual({
      id: 1,
      name: 'アイテム 1',
      category: 'tops',
      imageUrl: 'https://cdn.example.test/items/1/1.jpg',
    });
    expect(detail.latest.candidates[0]!.items[0]!.imageUrl).toBeNull();
    expect(signed).toEqual(['items/1/1.jpg', 'items/1/2.jpg', 'items/1/5.jpg', 'items/1/3.jpg']);
  });
});
