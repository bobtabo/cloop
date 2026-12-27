/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { isOnOrBeforeToday } from '@cloop/shared';

import { BusinessRuleError } from '../../support/errors/business-rule-error';
import { NotFoundError } from '../../support/errors/not-found-error';
import { ValidationError } from '../../support/errors/validation-error';
import { ItemCondition } from '../../domain/item/condition/item-condition';
import { ItemImageCondition } from '../../domain/item/condition/item-image-condition';
import { ItemProductCondition } from '../../domain/item/condition/item-product-condition';
import type { Item, ItemAttributes } from '../../domain/item/entity/item';
import { ItemImage } from '../../domain/item/entity/item-image';
import type { ItemImageRepository } from '../../domain/item/repository/item-image-repository';
import type { ItemProductRepository } from '../../domain/item/repository/item-product-repository';
import type { ItemRepository } from '../../domain/item/repository/item-repository';
import { ItemCursor } from '../../domain/item/valueobject/item-cursor';
import { ItemDetailVo } from '../../domain/item/valueobject/item-detail-vo';
import { ItemListVo } from '../../domain/item/valueobject/item-list-vo';
import { ItemProductVo } from '../../domain/item/valueobject/item-product-vo';
import { ItemSummaryVo } from '../../domain/item/valueobject/item-summary-vo';
import { WearRecordItemCondition } from '../../domain/wear-record/condition/wear-record-item-condition';
import type { WearRecordItemRepository } from '../../domain/wear-record/repository/wear-record-item-repository';
import { WearStatsVo } from '../../domain/wear-record/valueobject/wear-stats-vo';
import type { ImageSanitizer } from '../../domain/image/gateway/image-sanitizer';
import type { ImageStorage } from '../../domain/image/gateway/image-storage';
import type { ImageUrlSigner } from '../../domain/image/gateway/image-url-signer';
import type { Logger } from '../../support/logging/logger';
import { ImageService } from '../image/image-service';
import type { ItemListDto } from './dto/item-list-dto';
import type { ItemImageInput } from './dto/item-update-dto';

/** 画像の表示用の署名付き URL の有効期限（秒。#24）。問い合わせのたびに作る。 */
export const ITEM_IMAGE_URL_EXPIRES_SECONDS = 60 * 60;

export type ItemServiceDeps = {
  items: ItemRepository;
  itemImages: ItemImageRepository;
  itemProducts: ItemProductRepository;
  wearRecordItems: WearRecordItemRepository;
  storage: ImageStorage;
  sanitizer: ImageSanitizer;
  imageUrlSigner: ImageUrlSigner;
  createId: () => string;
  now: () => Date;
  logger: Logger;
};

/**
 * アイテムのユースケースに共通の処理をまとめる Service クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class ItemService {
  private readonly images: ImageService;

  /**
   * コンストラクタです。
   *
   * @param deps - 依存する部品
   */
  constructor(private readonly deps: ItemServiceDeps) {
    this.images = new ImageService(deps);
  }

  /**
   * 現在の日時を返します。
   *
   * @returns 現在の日時
   */
  now(): Date {
    return this.deps.now();
  }

  /**
   * 購入日が今日以前（日本時間。#33）かを確かめます。
   *
   * @param attributes - アイテムの属性
   * @param field - 違反の位置（例：`items[0].purchase_date`）
   * @param now - 現在の日時
   * @throws ValidationError 購入日が今日より後のとき
   */
  assertPurchaseDate(attributes: ItemAttributes, field: string, now: Date): void {
    if (attributes.purchaseDate !== null && !isOnOrBeforeToday(attributes.purchaseDate, { now: () => now })) {
      throw new ValidationError([{ field, code: 'out_of_range' }]);
    }
  }

  /**
   * 本人の、論理削除されていないアイテムを取得します。
   *
   * @param userId - ユーザー ID
   * @param itemId - アイテム ID
   * @returns アイテム
   * @throws NotFoundError 無い・ほかのユーザーの・論理削除済みのとき（#29）
   */
  async findItem(userId: number, itemId: number): Promise<Item> {
    const item = await this.deps.items.findById(new ItemCondition({ userId, id: itemId }));
    if (!item) throw new NotFoundError();
    return item;
  }

  /**
   * 検索条件に合うアイテムを、limit + 1 件まで検索します。
   *
   * @param condition - 検索条件
   * @returns アイテムの一覧
   */
  findItems(condition: ItemCondition): Promise<Item[]> {
    return this.deps.items.findByCondition(condition);
  }

  /**
   * アイテムを登録します（トランザクションの中で呼びます）。
   *
   * @param item - 登録するアイテム
   * @returns ID を入れたアイテム
   */
  createItem(item: Item): Promise<Item> {
    return this.deps.items.create(item);
  }

  /**
   * 属性・論理削除を、楽観排他ロックで保存します。
   *
   * @param item - 保存するアイテム
   * @param version - 更新前のバージョン（楽観排他ロック）
   * @throws NotFoundError アイテムが無いとき
   * @throws ConflictError version が違うとき
   */
  updateItem(item: Item, version: number): Promise<void> {
    return this.deps.items.update(item, version);
  }

  /**
   * お気に入りだけを保存します。
   *
   * @param item - 保存するアイテム
   */
  updateFavorite(item: Item): Promise<void> {
    return this.deps.items.updateFavorite(item);
  }

  /**
   * 一時領域の画像を、保存領域に移します（EXIF を除いて保存します。#24）。
   *
   * 移した画像のキーは、1 枚ごとに promoted に足します（途中の画像で失敗しても、それまでに移した画像を消せるようにするためです）。
   *
   * @param userId - ユーザー ID
   * @param imageKeys - 一時領域の画像のキー
   * @param promoted - 移した画像のキーを足していく配列
   * @returns 保存領域のキー（imageKeys と同じ順）
   * @throws BusinessRuleError 一時領域の画像が無いとき（image_not_found）
   */
  async promoteImages(userId: number, imageKeys: readonly string[], promoted: string[]): Promise<string[]> {
    const keys: string[] = [];
    for (const imageKey of imageKeys) {
      const key = await this.images.promoteUploaded(userId, imageKey);
      promoted.push(key);
      keys.push(key);
    }
    return keys;
  }

  /**
   * 使われなくなった（登録・更新に失敗した）、保存領域に移した画像を消します。失敗はログだけにします。
   *
   * @param promoted - 移した画像のキー
   */
  async discardPromoted(promoted: readonly string[]): Promise<void> {
    await this.deps.storage
      .delete(promoted)
      .catch((error: unknown) => this.deps.logger.warn('item_image_cleanup_failed', { count: promoted.length, error }));
  }

  /**
   * 保存領域の画像を消します。着用履歴から参照されている画像は残します（#24）。失敗はログだけにします（保存は確定済み）。
   *
   * @param userId - ユーザー ID
   * @param keys - 消す画像のキー
   */
  async deleteUnreferencedImages(userId: number, keys: readonly string[]): Promise<void> {
    if (keys.length === 0) return;
    try {
      const referenced = await this.deps.wearRecordItems.findReferencedImageKeys(
        new WearRecordItemCondition({ userId, itemImageKeys: keys }),
      );
      await this.deps.storage.delete(keys.filter((key) => !referenced.has(key)));
    } catch (error) {
      this.deps.logger.warn('item_image_delete_failed', { count: keys.length, error });
    }
  }

  /**
   * アイテムの画像を登録します（保存領域のキーの順が表示順）。
   *
   * @param item - アイテム
   * @param storageKeys - 保存領域のキー
   * @param now - 現在の日時
   */
  async addImages(item: Item, storageKeys: readonly string[], now: Date): Promise<void> {
    await this.deps.itemImages.create(
      storageKeys.map((key, sortOrder) => ItemImage.create(item.requiredId, key, sortOrder, now)),
    );
  }

  /**
   * アイテムの画像を、編集後の並びにします（トランザクションの中で呼びます）。
   *
   * 送られなかった既存の画像は消し、新しい画像は登録します。
   *
   * @param item - アイテム
   * @param inputs - 編集後の画像の並び
   * @param storageKeyOf - 一時領域のキーから保存領域のキーを引く関数
   * @param now - 現在の日時
   * @returns 外した画像のキー
   * @throws BusinessRuleError そのアイテムの画像でない ID のとき（image_not_found）
   */
  async replaceImages(
    item: Item,
    inputs: readonly ItemImageInput[],
    storageKeyOf: (imageKey: string) => string,
    now: Date,
  ): Promise<string[]> {
    const itemId = item.requiredId;
    const current = await this.deps.itemImages.findByCondition(new ItemImageCondition({ itemId }));
    const byId = new Map(current.map((image) => [image.requiredId, image]));
    const keptIds = new Set(inputs.flatMap((input) => ('imageId' in input ? [input.imageId] : [])));
    if ([...keptIds].some((id) => !byId.has(id))) {
      throw new BusinessRuleError('image_not_found');
    }
    const removed = current.filter((image) => !keptIds.has(image.requiredId));
    await this.deps.itemImages.deleteByCondition(
      new ItemImageCondition({ itemId, ids: removed.map((image) => image.requiredId) }),
    );

    const kept: ItemImage[] = [];
    const added: ItemImage[] = [];
    inputs.forEach((input, sortOrder) => {
      if ('imageId' in input) {
        const image = byId.get(input.imageId)!;
        image.sortOrder = sortOrder;
        kept.push(image);
      } else {
        added.push(ItemImage.create(itemId, storageKeyOf(input.imageKey), sortOrder, now));
      }
    });
    await this.deps.itemImages.updateSortOrders(kept);
    await this.deps.itemImages.create(added);
    return removed.map((image) => image.storageKey);
  }

  /**
   * 一覧の入力を、検索条件にします。
   *
   * @param dto - 入力の DTO
   * @returns 検索条件
   * @throws ValidationError 条件の違う・形の違うカーソルのとき
   */
  toCondition(dto: ItemListDto): ItemCondition {
    const after = dto.cursor === null ? null : ItemCursor.decode(dto.cursor, dto.sort, dto.sortType);
    if (dto.cursor !== null && after === null) {
      throw new ValidationError([{ field: 'cursor', code: 'invalid_format' }]);
    }
    return new ItemCondition({
      userId: dto.userId,
      keyword: dto.keyword,
      categories: dto.categories.length > 0 ? dto.categories : null,
      ...(dto.isFavorite ? { isFavorite: true } : {}),
      sort: dto.sort,
      sortType: dto.sortType,
      limit: dto.limit,
      after,
    });
  }

  /**
   * アイテムの詳細にします（画像の URL・商品情報・着用の集計を足します）。
   *
   * @param item - アイテム
   * @returns アイテムの詳細
   */
  async toDetailVo(item: Item): Promise<ItemDetailVo> {
    const itemId = item.requiredId;
    const [images, product, [stats]] = await Promise.all([
      this.deps.itemImages.findByCondition(new ItemImageCondition({ itemId })),
      this.deps.itemProducts.findById(new ItemProductCondition({ itemId })),
      this.deps.wearRecordItems.findWearStats(new WearRecordItemCondition({ userId: item.userId, itemId })),
    ]);
    const wear = stats ?? WearStatsVo.none(itemId);
    return new ItemDetailVo({
      ...item,
      id: itemId,
      images: await Promise.all(
        images.map(async (image) => ({ id: image.requiredId, url: await this.sign(image.storageKey) })),
      ),
      product: product ? new ItemProductVo(product) : null,
      lastWornOn: wear.lastWornOn,
      wearCount: wear.wearCount,
    });
  }

  /**
   * 一覧の 1 ページにします（limit + 1 件目があれば、次のページのカーソルを付けます）。
   *
   * @param rows - 検索したアイテム（limit + 1 件まで）
   * @param condition - 検索条件
   * @returns アイテムの一覧の 1 ページ
   */
  async toListVo(rows: readonly Item[], condition: ItemCondition): Promise<ItemListVo> {
    const page = condition.limit === null ? [...rows] : rows.slice(0, condition.limit);
    const ids = page.map((item) => item.requiredId);
    const [representatives, stats] = await Promise.all([
      this.deps.itemImages.findRepresentatives(new ItemImageCondition({ itemIds: ids })),
      condition.sort === 'last_worn_on' && condition.userId !== null
        ? this.deps.wearRecordItems.findWearStats(
            new WearRecordItemCondition({ userId: condition.userId, itemIds: ids }),
          )
        : Promise.resolve([]),
    ]);
    const imageOf = new Map(representatives.map((image) => [image.itemId, image.storageKey]));
    const lastWornOf = new Map(stats.map((stat) => [stat.itemId, stat.lastWornOn]));
    const summaries = await Promise.all(
      page.map(async (item) => {
        const key = imageOf.get(item.requiredId);
        return new ItemSummaryVo({ ...item, id: item.requiredId, imageUrl: key ? await this.sign(key) : null });
      }),
    );
    const last = condition.limit !== null && rows.length > condition.limit ? page.at(-1) : undefined;
    const next = last
      ? ItemCursor.of(condition.sort, condition.sortType, last, lastWornOf.get(last.requiredId) ?? null).encode()
      : null;
    return new ItemListVo(summaries, next);
  }

  /**
   * 画像の表示用の署名付き URL を作ります。
   *
   * @param key - 保存領域のキー
   * @returns 署名付き URL
   */
  private sign(key: string): Promise<string> {
    return this.deps.imageUrlSigner.sign(key, ITEM_IMAGE_URL_EXPIRES_SECONDS);
  }
}
