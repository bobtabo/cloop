import { and, asc, eq, inArray, sql } from 'drizzle-orm';

import { ItemImage } from '../../domain/item/entity/item-image';
import type { ItemImageRepository } from '../../domain/item/repository/item-image-repository';
import { itemImages } from '../model';
import type { DrizzleTransactionRunner } from './database';

/** 表示順を入れ替えるときに、一時的に足す値（一意の制約 (item_id, sort_order) に当たらないようにする）。 */
const SORT_ORDER_SHIFT = 100;

const toEntity = (row: typeof itemImages.$inferSelect): ItemImage =>
  new ItemImage({
    id: row.id,
    itemId: row.itemId,
    storageKey: row.storageKey,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt,
  });

/** アイテムの画像（item_images）の DB のリポジトリ。 */
export class DrizzleItemImageRepository implements ItemImageRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findByItemId(itemId: number): Promise<ItemImage[]> {
    const rows = await this.db
      .select()
      .from(itemImages)
      .where(eq(itemImages.itemId, itemId))
      .orderBy(asc(itemImages.sortOrder));
    return rows.map(toEntity);
  }

  async findRepresentativesByItemIds(itemIds: readonly number[]): Promise<ItemImage[]> {
    if (itemIds.length === 0) return [];
    // アイテムごとに表示順が最小の画像
    const firstOrder = this.db
      .select({ itemId: itemImages.itemId, sortOrder: sql<number>`MIN(${itemImages.sortOrder})`.as('first_order') })
      .from(itemImages)
      .where(inArray(itemImages.itemId, [...itemIds]))
      .groupBy(itemImages.itemId)
      .as('first_images');
    const rows = await this.db
      .select({ image: itemImages })
      .from(itemImages)
      .innerJoin(
        firstOrder,
        and(eq(itemImages.itemId, firstOrder.itemId), eq(itemImages.sortOrder, firstOrder.sortOrder)),
      );
    return rows.map((row) => toEntity(row.image));
  }

  async create(images: readonly ItemImage[]): Promise<void> {
    if (images.length === 0) return;
    await this.db.insert(itemImages).values(
      images.map((image) => ({
        itemId: image.itemId,
        storageKey: image.storageKey,
        sortOrder: image.sortOrder,
        createdAt: image.createdAt,
      })),
    );
  }

  async deleteByIds(itemId: number, ids: readonly number[]): Promise<void> {
    if (ids.length === 0) return;
    await this.db.delete(itemImages).where(and(eq(itemImages.itemId, itemId), inArray(itemImages.id, [...ids])));
  }

  async updateSortOrders(itemId: number, images: readonly ItemImage[]): Promise<void> {
    if (images.length === 0) return;
    // 並び順の一意の制約に当たらないよう、いったん後ろにずらしてから並べ直す
    await this.db
      .update(itemImages)
      .set({ sortOrder: sql`${itemImages.sortOrder} + ${SORT_ORDER_SHIFT}` })
      .where(eq(itemImages.itemId, itemId));
    for (const image of images) {
      await this.db
        .update(itemImages)
        .set({ sortOrder: image.sortOrder })
        .where(and(eq(itemImages.itemId, itemId), eq(itemImages.id, image.requiredId)));
    }
  }
}
