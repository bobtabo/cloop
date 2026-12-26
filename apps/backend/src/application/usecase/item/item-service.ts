import { isOnOrBeforeToday } from '@cloop/shared';

import { BusinessRuleError, NotFoundError, ValidationError } from '../../../domain/error';
import { ItemCondition } from '../../../domain/item/condition/item-condition';
import { ItemImageCondition } from '../../../domain/item/condition/item-image-condition';
import { ItemProductCondition } from '../../../domain/item/condition/item-product-condition';
import type { Item, ItemAttributes } from '../../../domain/item/entity/item';
import { ItemImage } from '../../../domain/item/entity/item-image';
import type { ItemImageRepository } from '../../../domain/item/repository/item-image-repository';
import type { ItemProductRepository } from '../../../domain/item/repository/item-product-repository';
import type { ItemRepository } from '../../../domain/item/repository/item-repository';
import { ItemCursor } from '../../../domain/item/valueobject/item-cursor';
import { ItemDetailVo } from '../../../domain/item/valueobject/item-detail-vo';
import { ItemListVo } from '../../../domain/item/valueobject/item-list-vo';
import { ItemSummaryVo } from '../../../domain/item/valueobject/item-summary-vo';
import { WearRecordItemCondition } from '../../../domain/wear-record/condition/wear-record-item-condition';
import type { WearRecordItemRepository } from '../../../domain/wear-record/repository/wear-record-item-repository';
import { WearStatsVo } from '../../../domain/wear-record/valueobject/wear-stats-vo';
import type { ImageSanitizer } from '../../../domain/image/gateway/image-sanitizer';
import type { ImageStorage } from '../../../domain/image/gateway/image-storage';
import type { ImageUrlSigner } from '../../../domain/image/gateway/image-url-signer';
import type { Logger } from '../../../support/logger';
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

/** アイテムのユースケースに共通の処理。 */
export class ItemService {
  private readonly images: ImageService;

  constructor(private readonly deps: ItemServiceDeps) {
    this.images = new ImageService(deps);
  }

  now(): Date {
    return this.deps.now();
  }

  /** 購入日は今日以前（日本時間。#33）。field は違反の位置（例：`items[0].purchase_date`）。 */
  assertPurchaseDate(attributes: ItemAttributes, field: string, now: Date): void {
    if (attributes.purchaseDate !== null && !isOnOrBeforeToday(attributes.purchaseDate, { now: () => now })) {
      throw new ValidationError([{ field, code: 'out_of_range' }]);
    }
  }

  /** 本人の、論理削除されていないアイテム。無ければ 404（ほかのユーザーの・論理削除済みも同じ。#29）。 */
  async findItem(userId: number, itemId: number): Promise<Item> {
    const item = await this.deps.items.findById(new ItemCondition({ userId, id: itemId }));
    if (!item) throw new NotFoundError();
    return item;
  }

  /** 検索条件に合うアイテム（limit + 1 件まで）。 */
  findItems(condition: ItemCondition): Promise<Item[]> {
    return this.deps.items.findByCondition(condition);
  }

  /** アイテムを登録し、ID を入れたアイテムを返す（トランザクションの中で呼ぶ）。 */
  createItem(item: Item): Promise<Item> {
    return this.deps.items.create(item);
  }

  /** 属性・論理削除を、楽観排他ロックで保存する。 */
  updateItem(item: Item, version: number): Promise<void> {
    return this.deps.items.update(item, version);
  }

  /** お気に入りだけを保存する。 */
  updateFavorite(item: Item): Promise<void> {
    return this.deps.items.updateFavorite(item);
  }

  /**
   * 一時領域の画像を、保存領域に移す（EXIF を除いて保存する。#24）。
   * 移した画像のキーは、1 枚ごとに promoted に足す（途中の画像で失敗しても、それまでに移した画像を消せるように）。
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

  /** 使われなくなった（登録・更新に失敗した）、保存領域に移した画像を消す。失敗はログだけにする。 */
  async discardPromoted(promoted: readonly string[]): Promise<void> {
    await this.deps.storage
      .delete(promoted)
      .catch((error: unknown) => this.deps.logger.warn('item_image_cleanup_failed', { count: promoted.length, error }));
  }

  /** 保存領域の画像を消す。着用履歴から参照されている画像は残す（#24）。失敗はログだけにする（保存は確定済み）。 */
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

  /** アイテムの画像を登録する（保存領域のキーの順が表示順）。 */
  async addImages(item: Item, storageKeys: readonly string[], now: Date): Promise<void> {
    await this.deps.itemImages.create(
      storageKeys.map((key, sortOrder) => ItemImage.create(item.requiredId, key, sortOrder, now)),
    );
  }

  /**
   * アイテムの画像を、編集後の並びにする（トランザクションの中で呼ぶ）。
   * 送られなかった既存の画像は消し、新しい画像は登録する。そのアイテムの画像でない ID は 400（image_not_found）。
   * 外した画像のキーを返す。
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

  /** 一覧の入力を、検索条件にする。条件の違う・形の違うカーソルは 400。 */
  toCondition(dto: ItemListDto): ItemCondition {
    const after = dto.cursor === null ? null : ItemCursor.decode(dto.cursor, dto.sort, dto.sortType);
    if (dto.cursor !== null && after === null) {
      throw new ValidationError([{ field: 'cursor', code: 'invalid_format' }]);
    }
    return new ItemCondition({
      userId: dto.userId,
      keyword: dto.keyword,
      categories: dto.categories,
      ...(dto.favoritesOnly ? { isFavorite: true } : {}),
      sort: dto.sort,
      sortType: dto.sortType,
      limit: dto.limit,
      after,
    });
  }

  /** アイテムの詳細にする（画像の URL・商品情報・着用の集計を足す）。 */
  async toDetailVo(item: Item): Promise<ItemDetailVo> {
    const itemId = item.requiredId;
    const [images, product, [stats]] = await Promise.all([
      this.deps.itemImages.findByCondition(new ItemImageCondition({ itemId })),
      this.deps.itemProducts.findById(new ItemProductCondition({ itemId })),
      this.deps.wearRecordItems.findWearStats(new WearRecordItemCondition({ userId: item.userId, itemId })),
    ]);
    const wear = stats ?? WearStatsVo.none(itemId);
    return new ItemDetailVo({
      id: itemId,
      ...item.attributes(),
      isFavorite: item.isFavorite,
      images: await Promise.all(
        images.map(async (image) => ({ id: image.requiredId, url: await this.sign(image.storageKey) })),
      ),
      product: product
        ? {
            service: product.service,
            productName: product.productName,
            price: product.price,
            shopName: product.shopName,
            url: product.url,
            fetchedAt: product.fetchedAt,
          }
        : null,
      lastWornOn: wear.lastWornOn,
      wearCount: wear.wearCount,
      version: item.version,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    });
  }

  /** 一覧の 1 ページにする（limit + 1 件目があれば、次のページのカーソルを付ける）。 */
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
        return new ItemSummaryVo({
          id: item.requiredId,
          name: item.name,
          category: item.category,
          color: item.color,
          brand: item.brand,
          isFavorite: item.isFavorite,
          imageUrl: key ? await this.sign(key) : null,
        });
      }),
    );
    const last = condition.limit !== null && rows.length > condition.limit ? page.at(-1) : undefined;
    const next = last
      ? ItemCursor.of(condition.sort, condition.sortType, last, lastWornOf.get(last.requiredId) ?? null).encode()
      : null;
    return new ItemListVo(summaries, next);
  }

  private sign(key: string): Promise<string> {
    return this.deps.imageUrlSigner.sign(key, ITEM_IMAGE_URL_EXPIRES_SECONDS);
  }
}
