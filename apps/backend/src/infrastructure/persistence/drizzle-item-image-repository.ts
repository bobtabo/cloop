import { and, asc, eq, sql } from 'drizzle-orm';

import type { ItemImageCondition } from '../../domain/item/condition/item-image-condition';
import { ItemImage } from '../../domain/item/entity/item-image';
import type { ItemImageRepository } from '../../domain/item/repository/item-image-repository';
import { itemImages } from '../model';
import { type ConditionEntry, conditionWhere, matchesNothing } from './condition-where';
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

const entriesOf = (condition: ItemImageCondition): ConditionEntry[] => [
  [itemImages.id, condition.id],
  [itemImages.itemId, condition.itemId],
  [itemImages.storageKey, condition.storageKey],
  [itemImages.sortOrder, condition.sortOrder],
  [itemImages.createdAt, condition.createdAt],
  [itemImages.id, condition.ids],
  [itemImages.itemId, condition.itemIds],
];

/** アイテムの画像（item_images）の DB のリポジトリ。 */
export class DrizzleItemImageRepository implements ItemImageRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findByCondition(condition: ItemImageCondition): Promise<ItemImage[]> {
    const entries = entriesOf(condition);
    if (matchesNothing(entries)) return [];
    const rows = await this.db
      .select()
      .from(itemImages)
      .where(conditionWhere(entries))
      .orderBy(asc(itemImages.itemId), asc(itemImages.sortOrder));
    return rows.map(toEntity);
  }

  async findRepresentatives(condition: ItemImageCondition): Promise<ItemImage[]> {
    const entries = entriesOf(condition);
    if (matchesNothing(entries)) return [];
    // アイテムごとに表示順が最小の画像
    const firstOrder = this.db
      .select({ itemId: itemImages.itemId, sortOrder: sql<number>`MIN(${itemImages.sortOrder})`.as('first_order') })
      .from(itemImages)
      .where(conditionWhere(entries))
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

  async deleteByCondition(condition: ItemImageCondition): Promise<void> {
    const entries = entriesOf(condition);
    if (matchesNothing(entries)) return;
    await this.db.delete(itemImages).where(conditionWhere(entries));
  }

  async updateSortOrders(images: readonly ItemImage[]): Promise<void> {
    const [first] = images;
    if (first === undefined) return;
    const itemId = first.itemId;
    if (images.some((image) => image.itemId !== itemId)) throw new Error('表示順は同じアイテムの画像だけを付け直す');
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
