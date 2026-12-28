/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { type DateString, type Region, today, tomorrow } from '@cloop/shared';

import { BusinessRuleError } from '../../errors/business-rule-error';
import { ConflictError } from '../../errors/conflict-error';
import { NotFoundError } from '../../errors/not-found-error';
import type { ImageUrlSigner } from '../../domain/image/gateway/image-url-signer';
import { ItemCondition } from '../../domain/item/condition/item-condition';
import { ItemImageCondition } from '../../domain/item/condition/item-image-condition';
import type { Item } from '../../domain/item/entity/item';
import type { ItemImageRepository } from '../../domain/item/repository/item-image-repository';
import type { ItemRepository } from '../../domain/item/repository/item-repository';
import {
  type Suggestion,
  type SuggestedItem,
  SUGGESTION_TTL_SECONDS,
  SUGGESTION_WEAR_HISTORY_LIMIT,
  type SuggestionCondition,
  type SuggestionInput,
  type SuggestionPlan,
  type SuggestionRegeneration,
  type SuggestionRules,
  type SuggestionSet,
  type SuggestionSetDetail,
  toSuggestion,
  planOf,
  toSuggestionSetDetail,
} from '../../domain/suggestion';
import { UserSettingCondition } from '../../domain/user/condition/user-setting-condition';
import type { UserSettingRepository } from '../../domain/user/repository/user-setting-repository';
import type { WearRecord } from '../../domain/wear-record/entity/wear-record';
import { WearRecordCondition } from '../../domain/wear-record/condition/wear-record-condition';
import { WearRecordItemCondition } from '../../domain/wear-record/condition/wear-record-item-condition';
import type { WearRecordItemRepository } from '../../domain/wear-record/repository/wear-record-item-repository';
import type { WearRecordRepository } from '../../domain/wear-record/repository/wear-record-repository';
import type { WeatherProvider } from '../../domain/weather/gateway/weather-provider';
import type { WeatherForecastVo } from '../../domain/weather/valueobject/weather-forecast-vo';
import type { Cache } from '../../support/cache/cache';
import { userKey } from '../../support/cache/keys';
import { attributes } from '../../support/mappers/assign';
import type { Logger } from '../../support/logging/logger';
import { userGone } from '../user/user-service';
import { WeatherService } from '../weather/weather-service';

/** AI に渡さない着用履歴の項目（ID・登録日時などの管理の項目）。 */
const WEAR_HISTORY_EXCLUDED_FIELDS = [
  'id',
  'userId',
  'weatherObservedAt',
  'version',
  'createdAt',
  'updatedAt',
] as const;

type WearHistoryFields = Omit<WearRecord, (typeof WEAR_HISTORY_EXCLUDED_FIELDS)[number]>;

/** 提案の画面で表示する代表画像の署名付き URL の有効期限（秒）。 */
export const SUGGESTION_IMAGE_URL_EXPIRES_SECONDS = 60 * 60;

export type SuggestionServiceDeps = {
  /**
   * 提案結果の保持先（使えなくても止めないキャッシュ、#23）。
   * 天気予報のキャッシュにも使う。
   */
  cache: Cache;
  items: Pick<ItemRepository, 'findByCondition'>;
  itemImages: Pick<ItemImageRepository, 'findRepresentatives'>;
  userSettings: Pick<UserSettingRepository, 'findById'>;
  wearRecords: WearRecordRepository;
  wearRecordItems: Pick<WearRecordItemRepository, 'findByCondition'>;
  weather: WeatherProvider;
  imageUrlSigner: ImageUrlSigner;
  now: () => Date;
  logger: Logger;
};

/** 提案の条件の入力（活動地域は省略できる）。 */
export type SuggestionConditionInput = Omit<SuggestionCondition, 'region'> & { region: Region | null };

/** 本人の保有中のアイテム（AI に渡す属性と、提案結果に載せる名前・カテゴリー・代表画像）。 */
export type OwnedItems = { items: Item[]; suggested: Map<number, SuggestedItem> };

/** いまのアイテムで確かめた提案結果（stored は保持している値のまま、置き換えるときの比較に使う）。 */
export type VerifiedSuggestionSet = { stored: SuggestionSet; set: SuggestionSet; owned: OwnedItems };

/**
 * 提案結果のキャッシュのキーを作ります（ユーザーごとに 1 組、退会時に消す）。
 *
 * @param userId - ユーザー ID
 * @returns キャッシュのキー
 */
export const suggestionCacheKey = (userId: number) => userKey('suggestion', userId, 'set');

/**
 * コーディネート提案のユースケースに共通の処理をまとめる Service クラスです（#2・#35）。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class SuggestionService {
  private readonly weatherService: WeatherService;

  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: SuggestionServiceDeps) {
    this.weatherService = new WeatherService({
      weather: deps.weather,
      cache: deps.cache,
      userSettings: deps.userSettings,
      now: deps.now,
      logger: deps.logger,
    });
  }

  /**
   * 提案の条件を確かめ、活動地域を決めます。
   *
   * @param userId - ユーザー ID
   * @param input - 提案の条件の入力
   * @returns 提案の条件（活動地域は、省略されたら利用設定の値）
   * @throws BusinessRuleError 対象日が今日・明日でない（date_out_of_range）・活動地域がない（region_not_set）・
   *   着たいアイテムと避けたいアイテムが重なる（conflicting_items）・使えないアイテムを指定した（invalid_item）とき
   */
  async resolveCondition(userId: number, input: SuggestionConditionInput): Promise<SuggestionCondition> {
    this.assertTargetDate(input.targetDate);
    const wanted = [...new Set(input.wantedItemIds)];
    const avoided = [...new Set(input.avoidedItemIds)];
    if (wanted.some((id) => avoided.includes(id))) {
      throw new BusinessRuleError('conflicting_items');
    }
    const region = input.region ?? (await this.weatherService.settingRegion(userId));
    if (wanted.length > 0 || avoided.length > 0) {
      const owned = new Set(
        (await this.deps.items.findByCondition(new ItemCondition({ userId, limit: null }))).map(
          (item) => item.requiredId,
        ),
      );
      if (![...wanted, ...avoided].every((id) => owned.has(id))) {
        throw new BusinessRuleError('invalid_item');
      }
    }
    return { targetDate: input.targetDate, region, scene: input.scene, wantedItemIds: wanted, avoidedItemIds: avoided };
  }

  /**
   * 対象日が今日・明日かを確かめます。
   *
   * @param date - 対象日
   * @throws BusinessRuleError 今日・明日でないとき（date_out_of_range）
   */
  assertTargetDate(date: DateString): void {
    const clock = { now: this.deps.now };
    if (date !== today(clock) && date !== tomorrow(clock)) {
      throw new BusinessRuleError('date_out_of_range');
    }
  }

  /**
   * 本人の保有中のアイテム（論理削除済みを除く）と、その代表画像を取得します。
   *
   * @param userId - ユーザー ID
   * @returns 保有中のアイテム
   */
  async ownedItems(userId: number): Promise<OwnedItems> {
    const items = await this.deps.items.findByCondition(new ItemCondition({ userId, limit: null }));
    const ids = items.map((item) => item.requiredId);
    const images = await this.deps.itemImages.findRepresentatives(new ItemImageCondition({ itemIds: ids }));
    const imageKeys = new Map(images.map((image) => [image.itemId, image.storageKey]));
    const suggested = new Map(
      items.map((item): [number, SuggestedItem] => [
        item.requiredId,
        {
          id: item.requiredId,
          name: item.name,
          category: item.category,
          imageKey: imageKeys.get(item.requiredId) ?? null,
        },
      ]),
    );
    return { items, suggested };
  }

  /**
   * AI の応答を確かめる決まりを作ります。
   *
   * @param owned - 保有中のアイテム
   * @param excluded - 含めてはいけないアイテム
   * @param required - 案に必ず含めるアイテム
   * @param requireOutfits - 全身のコーディネートが 1 案もなければ生成し直すか
   * @returns 確かめる決まり
   */
  rules(
    owned: OwnedItems,
    excluded: readonly number[],
    required: readonly number[],
    requireOutfits: boolean,
  ): SuggestionRules {
    return {
      items: new Map(owned.items.map((item) => [item.requiredId, item.category])),
      excluded: new Set(excluded),
      required: new Set(required),
      requireOutfits,
    };
  }

  /**
   * 対象日・活動地域の天気予報を取得します（キャッシュを使います）。
   *
   * @param condition - 提案の条件
   * @returns 天気予報
   * @throws BusinessRuleError 対象日が今日・明日でなくなったとき（date_out_of_range）
   * @throws ExternalServiceError 天気予報を取得できなかったとき
   */
  forecast(condition: SuggestionCondition): Promise<WeatherForecastVo> {
    return this.weatherService.forecast(condition.region, condition.targetDate);
  }

  /**
   * AI に渡す情報を組み立てます（アイテムは属性だけ、着用履歴は新しい順に上限まで、#35）。
   *
   * @param userId - ユーザー ID
   * @param input - 提案の条件・天気予報・保有中のアイテム・直前の結果・再提案の指定
   * @returns AI に渡す情報
   * @throws UnauthenticatedError 利用設定がない（退会した）とき
   */
  async buildInput(
    userId: number,
    input: {
      condition: SuggestionCondition;
      weather: WeatherForecastVo;
      owned: OwnedItems;
      previous: Suggestion | null;
      regeneration: SuggestionRegeneration | null;
    },
  ): Promise<SuggestionInput> {
    const setting = await this.deps.userSettings.findById(new UserSettingCondition({ userId }));
    if (setting === null) throw userGone();
    const records = await this.deps.wearRecords.findByCondition(
      new WearRecordCondition({ userId, limit: SUGGESTION_WEAR_HISTORY_LIMIT }),
    );
    const recordIds = records.map((record) => record.id!);
    const wornItems = await this.deps.wearRecordItems.findByCondition(
      new WearRecordItemCondition({ wearRecordIds: recordIds }),
    );
    const owned = input.owned.suggested;
    const { condition } = input;
    const previous: SuggestionPlan | null = input.previous ? planOf(input.previous) : null;
    return {
      condition: {
        targetDate: condition.targetDate,
        scene: condition.scene,
        wantedItemIds: condition.wantedItemIds.filter((id) => owned.has(id)),
        avoidedItemIds: condition.avoidedItemIds.filter((id) => owned.has(id)),
      },
      weather: input.weather,
      user: { temperatureTendency: setting.temperatureTendency, lifestyle: setting.lifestyle },
      items: input.owned.items.map((item) => ({
        id: item.requiredId,
        name: item.name,
        category: item.category,
        color: item.color,
        pattern: item.pattern,
        material: item.material,
        thickness: item.thickness,
        brand: item.brand,
        isFavorite: item.isFavorite,
      })),
      wearHistory: records.map((record) => ({
        ...(attributes(record, WEAR_HISTORY_EXCLUDED_FIELDS) as WearHistoryFields),
        items: wornItems
          .filter((worn) => worn.wearRecordId === record.id)
          .map((worn) => ({ id: worn.itemId, name: worn.itemName, category: worn.itemCategory })),
      })),
      previous,
      regeneration: input.regeneration,
    };
  }

  /**
   * アイテム ID だけの提案に、アイテムの名前・カテゴリー・代表画像を付けます。
   *
   * @param plan - アイテム ID だけの提案
   * @param owned - 保有中のアイテム
   * @returns 提案の結果
   */
  toSuggestion(plan: SuggestionPlan, owned: OwnedItems): Suggestion {
    return toSuggestion(plan, owned.suggested);
  }

  /**
   * 本人の提案結果を取得します。
   *
   * @param userId - ユーザー ID
   * @returns 提案結果
   * @throws NotFoundError 提案結果がない（保持期間が過ぎた・提案していない）とき
   */
  async findSet(userId: number): Promise<SuggestionSet> {
    const set = await this.deps.cache.get<SuggestionSet>(suggestionCacheKey(userId));
    if (!set) throw new NotFoundError();
    return set;
  }

  /**
   * 本人の提案結果を保持します（前の提案結果は置き換えます）。
   *
   * @param userId - ユーザー ID
   * @param set - 提案結果
   */
  async saveSet(userId: number, set: SuggestionSet): Promise<void> {
    await this.deps.cache.set(suggestionCacheKey(userId), set, SUGGESTION_TTL_SECONDS);
  }

  /**
   * 本人の提案結果を取得し、いまのアイテムで確かめます。
   * 表示・再提案の登録・再提案のジョブは、どれもこの確かめた提案結果で案の番号・アイテムを見ます（番号がずれないように）。
   *
   * @param userId - ユーザー ID
   * @returns 確かめた提案結果と、保持している値・保有中のアイテム
   * @throws NotFoundError 提案結果がないとき
   */
  async findVerifiedSet(userId: number): Promise<VerifiedSuggestionSet> {
    const stored = await this.findSet(userId);
    const owned = await this.ownedItems(userId);
    return { stored, set: this.verify(stored, owned), owned };
  }

  /**
   * 本人の提案結果が、読んだときのままのときだけ置き換えます（保持期間が過ぎていたら作り直さず、
   * 読んでから書くまでにほかの提案・再提案・復帰で変わっていたら上書きしません）。
   *
   * @param userId - ユーザー ID
   * @param stored - 読んだときの提案結果（findSet・findVerifiedSet の stored）
   * @param set - 新しい提案結果
   * @throws ConflictError 提案結果がなくなった・変わったとき（version_conflict）
   */
  async replaceSet(userId: number, stored: SuggestionSet, set: SuggestionSet): Promise<void> {
    const replaced = await this.deps.cache.compareAndReplace(
      suggestionCacheKey(userId),
      stored,
      set,
      SUGGESTION_TTL_SECONDS,
    );
    if (!replaced) throw new ConflictError('version_conflict', '提案結果がなくなった・変わりました');
  }

  /**
   * 提案結果を、いまのアイテムで確かめます（#35「AI 入出力制御」）。
   * 使えない（存在しない・論理削除済みの）アイテム・避けたいアイテムを含む案は除き、候補からもそのアイテムを除きます。
   * アイテムの名前・カテゴリー・代表画像は、いまの値にします。
   *
   * @param set - 提案結果
   * @param owned - 保有中のアイテム
   * @returns 確かめた提案結果
   */
  verify(set: SuggestionSet, owned: OwnedItems): SuggestionSet {
    const avoided = new Set(set.condition.avoidedItemIds);
    const usable = new Map([...owned.suggested].filter(([id]) => !avoided.has(id)));
    return {
      ...set,
      initial: toSuggestion(planOf(set.initial), usable),
      latest: toSuggestion(planOf(set.latest), usable),
    };
  }

  /**
   * 提案結果の代表画像を、署名付き URL にします。
   *
   * @param set - 提案結果
   * @returns 応答に載せる提案結果
   */
  toDetail(set: SuggestionSet): Promise<SuggestionSetDetail> {
    return toSuggestionSetDetail(set, (key) =>
      this.deps.imageUrlSigner.sign(key, SUGGESTION_IMAGE_URL_EXPIRES_SECONDS),
    );
  }

  /**
   * ロガーを返します。
   *
   * @returns ロガー
   */
  get logger(): Logger {
    return this.deps.logger;
  }
}
