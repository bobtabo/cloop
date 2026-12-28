/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import type { Category } from '@cloop/shared';
import { describe, expect, it } from 'vitest';

import { BusinessRuleError } from '../../../src/errors/business-rule-error';
import { ConflictError } from '../../../src/errors/conflict-error';
import { InvalidAiOutputError } from '../../../src/errors/invalid-ai-output-error';
import { NotFoundError } from '../../../src/errors/not-found-error';
import { SuggestionRunDto } from '../../../src/application/suggestion/dto/suggestion-run-dto';
import { SuggestionRegenerationRun } from '../../../src/application/suggestion/suggestion-regeneration-run';
import { SuggestionRevert } from '../../../src/application/suggestion/suggestion-revert';
import { SuggestionUserDto } from '../../../src/application/suggestion/dto/suggestion-user-dto';
import { SuggestionRun } from '../../../src/application/suggestion/suggestion-run';
import { suggestionCacheKey, SuggestionService } from '../../../src/application/suggestion/suggestion-service';
import { Item } from '../../../src/domain/item/entity/item';
import { ItemImage } from '../../../src/domain/item/entity/item-image';
import type { Job } from '../../../src/domain/job';
import type {
  SuggestionCondition,
  SuggestionInput,
  SuggestionRegeneration,
  SuggestionSet,
} from '../../../src/domain/suggestion';
import type { OutfitSuggester } from '../../../src/domain/suggestion/gateway/outfit-suggester';
import { UserSetting } from '../../../src/domain/user/entity/user-setting';
import { WearRecord } from '../../../src/domain/wear-record/entity/wear-record';
import { WearRecordItem } from '../../../src/domain/wear-record/entity/wear-record-item';
import { assign } from '../../../src/support/mappers/assign';
import { StubOutfitSuggester } from '../../../src/infrastructure/gateway/stub/stub-outfit-suggester';
import { MemoryCache, MemoryUserSettingRepository, MemoryUserStore } from '../../helpers/auth-fakes';
import { FakeWeatherProvider, fakeUrlSigner } from '../../helpers/fakes';
import { memoryItemRepositories } from '../../helpers/item-fakes';
import { captureLogger } from '../../helpers/test-helpers';

// 日本時間の 2026-12-27 09:00（今日は 2026-12-27、明日は 2026-12-28）
const NOW = new Date('2026-12-27T00:00:00Z');
const now = () => NOW;

const condition = (overrides: Partial<SuggestionCondition> = {}): SuggestionCondition => ({
  targetDate: '2026-12-27',
  region: 'tokyo',
  scene: 'work',
  wantedItemIds: [],
  avoidedItemIds: [],
  ...overrides,
});

/** AI の偽物（渡された情報を記録し、決めた応答を返す）。 */
class RecordingSuggester implements OutfitSuggester {
  readonly inputs: SuggestionInput[] = [];

  /**
   * コンストラクタです。
   *
   * @param output - 返す応答
   */
  constructor(private readonly output: unknown) {}

  /**
   * {@inheritDoc OutfitSuggester.suggest}
   */
  suggest(input: SuggestionInput): Promise<unknown> {
    this.inputs.push(input);
    return Promise.resolve(this.output);
  }
}

async function setup() {
  const store = new MemoryUserStore();
  store.settings.set(
    1,
    new UserSetting({
      userId: 1,
      region: 'tokyo',
      temperatureTendency: 'cold_sensitive',
      lifestyle: 'desk_work',
      version: 0,
      updatedAt: NOW,
    }),
  );
  const repos = memoryItemRepositories();
  const add = async (name: string, category: Category, deleted = false) => {
    const item = await repos.items.create(
      Item.create(
        1,
        {
          name,
          category,
          color: 'navy',
          pattern: null,
          material: 'ウール',
          thickness: 'thick',
          size: 'M',
          brand: null,
          purchasePrice: 9800,
          purchaseDate: null,
          purchaseShop: '店',
          memo: '個人的なメモ',
        },
        NOW,
      ),
    );
    if (deleted) {
      item.softDelete(NOW);
      repos.items.rows.find((row) => row.id === item.id)!.deletedAt = NOW;
    }
    return item.requiredId;
  };
  // 1: tops, 2: bottoms, 3: outer, 4: shoes, 5: tops, 6: 論理削除済み
  for (const [name, category] of [
    ['白シャツ', 'tops'],
    ['グレーのパンツ', 'bottoms'],
    ['ネイビーのコート', 'outer'],
    ['黒の革靴', 'shoes'],
    ['青のニット', 'tops'],
  ] as const) {
    await add(name, category);
  }
  await add('捨てたシャツ', 'tops', true);
  await repos.itemImages.create([
    new ItemImage({ id: null, itemId: 1, storageKey: 'items/1/shirt.jpg', sortOrder: 0, createdAt: NOW }),
  ]);
  const { logger, lines } = captureLogger();
  const cache = new MemoryCache(now);
  const weather = new FakeWeatherProvider();
  const service = new SuggestionService({
    cache,
    items: repos.items,
    itemImages: repos.itemImages,
    userSettings: new MemoryUserSettingRepository(store),
    wearRecords: repos.wearRecords,
    wearRecordItems: repos.wearRecordItems,
    weather,
    imageUrlSigner: fakeUrlSigner,
    now,
    logger,
  });
  return { service, cache, repos, weather, lines };
}

const JOB_ID = '00000000-0000-4000-8000-000000000001';

const job = (type: Job['type'], payload: unknown): Job => ({
  jobId: JOB_ID,
  userId: 1,
  type,
  status: 'processing',
  payload,
  createdAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
});

const output = {
  outfits: [
    { item_ids: [1, 2, 3, 4], reason: '寒い朝に合わせてコートを重ねます。' },
    { item_ids: [5, 2, 6], reason: '論理削除済みのアイテムを含む案' },
    { item_ids: [5, 2, 99], reason: '存在しないアイテムを含む案' },
  ],
  candidates: [
    { category: 'tops', item_ids: [1, 5, 6] },
    { category: 'bottoms', item_ids: [2] },
  ],
};

describe('SuggestionRun', () => {
  it('アイテムの属性・天気予報・利用設定・着用履歴を AI に渡し、確かめた結果を初回と直前の提案結果に保持する', async () => {
    const { service, cache, repos, weather, lines } = await setup();
    for (let day = 1; day <= 61; day += 1) {
      repos.wearRecords.rows.push(
        new WearRecord({
          id: day,
          userId: 1,
          wornOn: `2026-10-${String((day % 30) + 1).padStart(2, '0')}`,
          region: 'tokyo',
          scene: null,
          weatherCondition: 'cloudy',
          highCelsius: 15.5,
          lowCelsius: 8,
          precipitationMm: null,
          humidityPercent: 60,
          windSpeedMps: 2,
          weatherObservedAt: NOW,
          feeling: 'cold',
          satisfaction: 3,
          memo: '朝は寒かった',
          version: 0,
          createdAt: NOW,
          updatedAt: NOW,
        }),
      );
    }
    repos.wearRecords.rows.push(
      new WearRecord({ ...repos.wearRecords.rows[0]!, id: 100, wornOn: '2026-12-20', memo: 'いちばん新しい' }),
    );
    repos.wearRecordItems.rows.push(
      new WearRecordItem({
        wearRecordId: 100,
        itemId: 6,
        userId: 1,
        itemName: '捨てたシャツ',
        itemCategory: 'tops',
        itemImageKey: null,
      }),
    );
    const suggester = new RecordingSuggester(output);

    const set = await new SuggestionRun(service, suggester).execute(
      new SuggestionRunDto(job('suggestion', { condition: condition({ avoidedItemIds: [5], wantedItemIds: [3] }) })),
    );

    const [input] = suggester.inputs;
    expect(input!.items.map((item) => item.id)).toEqual(expect.arrayContaining([1, 2, 3, 4, 5]));
    expect(input!.items).toHaveLength(5);
    expect(input!.items.find((item) => item.id === 1)).toEqual({
      id: 1,
      name: '白シャツ',
      category: 'tops',
      color: 'navy',
      pattern: null,
      material: 'ウール',
      thickness: 'thick',
      brand: null,
      isFavorite: false,
    });
    expect(input!.user).toEqual({ temperatureTendency: 'cold_sensitive', lifestyle: 'desk_work' });
    expect(input!.weather).toMatchObject({ region: 'tokyo', date: '2026-12-27', highCelsius: 12.5 });
    expect(input!.condition).toEqual({
      targetDate: '2026-12-27',
      scene: 'work',
      wantedItemIds: [3],
      avoidedItemIds: [5],
    });
    expect(input!.wearHistory).toHaveLength(60);
    expect(input!.wearHistory[0]).toEqual({
      wornOn: '2026-12-20',
      region: 'tokyo',
      scene: null,
      weatherCondition: 'cloudy',
      highCelsius: 15.5,
      lowCelsius: 8,
      precipitationMm: null,
      humidityPercent: 60,
      windSpeedMps: 2,
      feeling: 'cold',
      satisfaction: 3,
      memo: 'いちばん新しい',
      items: [{ id: 6, name: '捨てたシャツ', category: 'tops' }],
    });
    expect(input!.previous).toBeNull();
    expect(weather.calls).toEqual([{ kind: 'forecast', region: 'tokyo', date: '2026-12-27' }]);

    // 論理削除済み・存在しない・避けたいアイテムを含む案と候補を除く
    expect(set.initial).toEqual({
      outfits: [
        {
          items: [
            { id: 1, name: '白シャツ', category: 'tops', imageKey: 'items/1/shirt.jpg' },
            { id: 2, name: 'グレーのパンツ', category: 'bottoms', imageKey: null },
            { id: 3, name: 'ネイビーのコート', category: 'outer', imageKey: null },
            { id: 4, name: '黒の革靴', category: 'shoes', imageKey: null },
          ],
          reason: '寒い朝に合わせてコートを重ねます。',
        },
      ],
      candidates: [
        { category: 'tops', items: [{ id: 1, name: '白シャツ', category: 'tops', imageKey: 'items/1/shirt.jpg' }] },
        { category: 'bottoms', items: [{ id: 2, name: 'グレーのパンツ', category: 'bottoms', imageKey: null }] },
      ],
    });
    expect(set.latest).toEqual(set.initial);
    expect(await cache.get(suggestionCacheKey(1))).toEqual(JSON.parse(JSON.stringify(set)));
    expect(lines).toContainEqual(
      expect.objectContaining({ message: 'suggestion_generated', item_count: 5, wear_history_count: 60 }),
    );
  });

  it('使える案が 1 つもなければ、生成し直す（InvalidAiOutputError）', async () => {
    const { service } = await setup();
    const suggester = new RecordingSuggester({ outfits: [{ item_ids: [6], reason: 'x' }], candidates: [] });
    await expect(
      new SuggestionRun(service, suggester).execute(
        new SuggestionRunDto(job('suggestion', { condition: condition() })),
      ),
    ).rejects.toThrow(InvalidAiOutputError);
  });

  it('保有中のアイテムがない・対象日が過ぎたときは、再試行しない失敗にする', async () => {
    const { service, repos } = await setup();
    const suggester = new RecordingSuggester(output);
    const run = (payload: unknown) =>
      new SuggestionRun(service, suggester).execute(new SuggestionRunDto(job('suggestion', payload)));
    await expect(run({ condition: condition({ targetDate: '2026-12-26' }) })).rejects.toMatchObject({
      code: 'date_out_of_range',
    });
    repos.items.rows.forEach((row) => (row.deletedAt = NOW));
    await expect(run({ condition: condition() })).rejects.toThrow(BusinessRuleError);
    expect(suggester.inputs).toHaveLength(0);
  });
});

describe('SuggestionRegenerationRun', () => {
  const regenerate = async (regeneration: SuggestionRegeneration, response: unknown) => {
    const env = await setup();
    const initial = await new SuggestionRun(env.service, new RecordingSuggester(output)).execute(
      new SuggestionRunDto(job('suggestion', { condition: condition() })),
    );
    const suggester = new RecordingSuggester(response);
    const set = await new SuggestionRegenerationRun(env.service, suggester).execute(
      new SuggestionRunDto(job('suggestion_regeneration', { suggestionId: JOB_ID, regeneration })),
    );
    return { ...env, initial, set, input: suggester.inputs[0]! };
  };

  it('変えるアイテムを含む案を除き、直前の提案結果だけを更新する（初回の提案結果と天気予報は変えない）', async () => {
    const { initial, set, input, weather, cache } = await regenerate(
      { pattern: 'change_items', outfitIndex: 0, itemIds: [1] },
      {
        outfits: [
          { item_ids: [1, 2], reason: '変えるアイテムを含む案' },
          { item_ids: [5, 2, 3, 4], reason: 'ニットに変えました。' },
        ],
        candidates: [{ category: 'tops', item_ids: [1, 5] }],
      },
    );
    expect(input.previous).toEqual({
      outfits: [{ itemIds: [1, 2, 3, 4], reason: '寒い朝に合わせてコートを重ねます。' }],
      candidates: [
        { category: 'tops', itemIds: [1, 5] },
        { category: 'bottoms', itemIds: [2] },
      ],
    });
    expect(input.regeneration).toEqual({ pattern: 'change_items', outfitIndex: 0, itemIds: [1] });
    expect(set.initial).toEqual(initial.initial);
    expect(set.weather).toEqual(JSON.parse(JSON.stringify(initial.weather)));
    expect(set.latest.outfits.map((outfit) => outfit.reason)).toEqual(['ニットに変えました。']);
    expect(set.latest.candidates).toEqual([{ category: 'tops', items: [expect.objectContaining({ id: 5 })] }]);
    expect(weather.calls).toHaveLength(1);
    expect((await cache.get<SuggestionSet>(suggestionCacheKey(1)))!.latest).toEqual(set.latest);
  });

  it('残すアイテムを含まない案を除く', async () => {
    const { set } = await regenerate(
      { pattern: 'keep_items', outfitIndex: 0, itemIds: [3] },
      {
        outfits: [
          { item_ids: [5, 2], reason: '残すアイテムがない' },
          { item_ids: [5, 2, 3], reason: 'コートを残しました。' },
        ],
        candidates: [],
      },
    );
    expect(set.latest.outfits.map((outfit) => outfit.reason)).toEqual(['コートを残しました。']);
  });

  it('カテゴリーの出し直しは、そのカテゴリーの候補だけを替える', async () => {
    const { initial, set } = await regenerate(
      { pattern: 'category', category: 'tops' },
      { outfits: [], candidates: [{ category: 'tops', item_ids: [5] }] },
    );
    expect(set.latest.outfits).toEqual(initial.latest.outfits);
    expect(set.latest.candidates).toEqual([
      { category: 'tops', items: [expect.objectContaining({ id: 5 })] },
      initial.latest.candidates[1],
    ]);
  });

  it('偽物の AI でも、残すアイテムを含み、変えるアイテムを含まない案を返す', async () => {
    const env = await setup();
    const stub = new StubOutfitSuggester();
    await new SuggestionRun(env.service, stub).execute(
      new SuggestionRunDto(job('suggestion', { condition: condition({ avoidedItemIds: [5] }) })),
    );
    const kept = await new SuggestionRegenerationRun(env.service, stub).execute(
      new SuggestionRunDto(
        job('suggestion_regeneration', {
          suggestionId: JOB_ID,
          regeneration: { pattern: 'keep_items', outfitIndex: 0, itemIds: [3] },
        }),
      ),
    );
    expect(kept.latest.outfits[0]!.items.map((item) => item.id)).toContain(3);
    const changed = await new SuggestionRegenerationRun(env.service, stub).execute(
      new SuggestionRunDto(
        job('suggestion_regeneration', {
          suggestionId: JOB_ID,
          regeneration: { pattern: 'change_items', outfitIndex: 0, itemIds: [1] },
        }),
      ),
    );
    expect(changed.latest.outfits[0]!.items.map((item) => item.id)).not.toContain(1);
    expect(changed.latest.outfits[0]!.items.map((item) => item.id)).not.toContain(5);
  });

  it('提案結果がない・対象がなくなったときは、再試行しない失敗にする', async () => {
    const env = await setup();
    const suggester = new RecordingSuggester(output);
    const run = (regeneration: SuggestionRegeneration) =>
      new SuggestionRegenerationRun(env.service, suggester).execute(
        new SuggestionRunDto(job('suggestion_regeneration', { suggestionId: JOB_ID, regeneration })),
      );
    await expect(run({ pattern: 'all' })).rejects.toThrow(NotFoundError);
    await new SuggestionRun(env.service, suggester).execute(
      new SuggestionRunDto(job('suggestion', { condition: condition() })),
    );
    await expect(run({ pattern: 'change_items', outfitIndex: 5, itemIds: [1] })).rejects.toMatchObject({
      code: 'invalid_regeneration_target',
    });
    env.repos.items.rows.find((row) => row.id === 3)!.deletedAt = NOW;
    await expect(run({ pattern: 'keep_items', outfitIndex: 0, itemIds: [3] })).rejects.toMatchObject({
      code: 'invalid_regeneration_target',
    });
  });

  it('提案の後にアイテムが削除されたら、表示と同じ（確かめた後の）案の番号で再提案する', async () => {
    const env = await setup();
    await new SuggestionRun(env.service, new RecordingSuggester(output)).execute(
      new SuggestionRunDto(job('suggestion', { condition: condition() })),
    );
    const stored = (await env.cache.get<SuggestionSet>(suggestionCacheKey(1)))!;
    await env.cache.set(
      suggestionCacheKey(1),
      {
        ...stored,
        latest: {
          ...stored.latest,
          outfits: [
            {
              items: [stored.latest.outfits[0]!.items[0]!, { id: 3, name: 'x', category: 'outer', imageKey: null }],
              reason: '後で削除される案',
            },
            { items: [{ id: 5, name: '青のニット', category: 'tops', imageKey: null }], reason: '表示では案 0' },
          ],
        },
      },
      3600,
    );
    env.repos.items.rows.find((row) => row.id === 3)!.deletedAt = NOW;
    const suggester = new RecordingSuggester({
      outfits: [{ item_ids: [5, 2], reason: 'ニットを残しました。' }],
      candidates: [],
    });
    const set = await new SuggestionRegenerationRun(env.service, suggester).execute(
      new SuggestionRunDto(
        job('suggestion_regeneration', {
          suggestionId: JOB_ID,
          regeneration: { pattern: 'keep_items', outfitIndex: 0, itemIds: [5] },
        }),
      ),
    );
    expect(suggester.inputs[0]!.previous!.outfits).toEqual([{ itemIds: [5], reason: '表示では案 0' }]);
    expect(set.latest.outfits.map((outfit) => outfit.reason)).toEqual(['ニットを残しました。']);
  });

  it('AI の呼び出しの間に提案結果が変わったら、上書きせずに失敗にする。復帰は読み直して戻す', async () => {
    const env = await setup();
    await new SuggestionRun(env.service, new RecordingSuggester(output)).execute(
      new SuggestionRunDto(job('suggestion', { condition: condition() })),
    );
    const newer = await new SuggestionRun(env.service, new RecordingSuggester(output)).execute(
      new SuggestionRunDto(job('suggestion', { condition: condition({ targetDate: '2026-12-28' }) })),
    );
    /** AI の呼び出しの間に、ほかの提案が終わる。 */
    class InterleavedSuggester extends RecordingSuggester {
      override async suggest(input: SuggestionInput): Promise<unknown> {
        await env.cache.set(suggestionCacheKey(1), newer, 3600);
        return super.suggest(input);
      }
    }
    await env.cache.set(suggestionCacheKey(1), { ...newer, condition: condition() }, 3600);
    await expect(
      new SuggestionRegenerationRun(env.service, new InterleavedSuggester(output)).execute(
        new SuggestionRunDto(
          job('suggestion_regeneration', { suggestionId: JOB_ID, regeneration: { pattern: 'all' } }),
        ),
      ),
    ).rejects.toThrow(ConflictError);
    expect(await env.cache.get(suggestionCacheKey(1))).toEqual(JSON.parse(JSON.stringify(newer)));

    let reads = 0;
    const findSet = env.service.findSet.bind(env.service);
    env.service.findSet = async (userId) => {
      const set = await findSet(userId);
      // 1 回目に読んだ後に、ほかの再提案が終わる
      reads += 1;
      if (reads === 1)
        await env.cache.set(suggestionCacheKey(1), { ...newer, latest: { outfits: [], candidates: [] } }, 3600);
      return set;
    };
    await new SuggestionRevert(env.service).execute(assign(new SuggestionUserDto(), { userId: 1 }));
    expect(reads).toBe(2);
    const reverted = (await env.cache.get<SuggestionSet>(suggestionCacheKey(1)))!;
    expect(reverted.latest).toEqual(reverted.initial);
  });

  it('登録した後に新しい提案結果に変わっていたら、新しい提案結果に効かせずに失敗にする', async () => {
    const env = await setup();
    await new SuggestionRun(env.service, new RecordingSuggester(output)).execute(
      new SuggestionRunDto(job('suggestion', { condition: condition() })),
    );
    const before = await env.cache.get(suggestionCacheKey(1));
    const suggester = new RecordingSuggester(output);
    await expect(
      new SuggestionRegenerationRun(env.service, suggester).execute(
        new SuggestionRunDto(
          job('suggestion_regeneration', {
            suggestionId: 'older-suggestion',
            regeneration: { pattern: 'category', category: 'tops' },
          }),
        ),
      ),
    ).rejects.toThrow(ConflictError);
    expect(suggester.inputs).toHaveLength(0);
    expect(await env.cache.get(suggestionCacheKey(1))).toEqual(before);
  });

  it('提案結果のキーは、退会の後片付けで消える', async () => {
    const env = await setup();
    await new SuggestionRun(env.service, new RecordingSuggester(output)).execute(
      new SuggestionRunDto(job('suggestion', { condition: condition() })),
    );
    expect(await env.cache.deleteUserKeys(1, ['suggestion'])).toBe(1);
    expect(await env.cache.get(suggestionCacheKey(1))).toBeNull();
  });
});
