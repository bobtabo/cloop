/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { and, asc, eq, sql } from 'drizzle-orm';

import type { ItemImageCondition } from '../../domain/item/condition/item-image-condition';
import { ItemImage } from '../../domain/item/entity/item-image';
import type { ItemImageRepository } from '../../domain/item/repository/item-image-repository';
import { itemImages } from '../model';
import { columnValues } from '../../support/repositories/column-values';
import { conditionWhere, matchesNothing } from '../../support/repositories/condition-where';
import type { DrizzleTransactionRunner } from './drizzle-transaction-runner';

/** 表示順を入れ替えるときに、一時的に足す値（一意の制約 (item_id, sort_order) に当たらないようにする）。 */
const SORT_ORDER_SHIFT = 100;

/**
 * 行をエンティティにします。
 *
 * @param row - item_images の行
 * @returns 画像のエンティティ
 */
const toEntity = (row: typeof itemImages.$inferSelect): ItemImage => new ItemImage(row);

/**
 * Condition の項目で絞る条件を作ります（配列の項目は「いずれか」）。
 *
 * @param condition - 検索条件
 * @returns WHERE の条件
 */
const whereOf = (condition: ItemImageCondition) =>
  conditionWhere(itemImages, condition, { convert: { ids: 'id', itemIds: 'itemId' } });

/**
 * アイテムの画像（item_images）の DB の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleItemImageRepository implements ItemImageRepository {
  /**
   * コンストラクタです。
   *
   * @param transactions - トランザクションの実行
   */
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  /**
   * いまのクエリの投げ先を返します（トランザクションの中なら同じトランザクション）。
   *
   * @returns クエリの投げ先
   */
  private get db() {
    return this.transactions.executor();
  }

  /**
   * {@inheritDoc ItemImageRepository.findByCondition}
   */
  async findByCondition(condition: ItemImageCondition): Promise<ItemImage[]> {
    if (matchesNothing(condition)) return [];
    const rows = await this.db
      .select()
      .from(itemImages)
      .where(whereOf(condition))
      .orderBy(asc(itemImages.itemId), asc(itemImages.sortOrder));
    return rows.map(toEntity);
  }

  /**
   * {@inheritDoc ItemImageRepository.findRepresentatives}
   */
  async findRepresentatives(condition: ItemImageCondition): Promise<ItemImage[]> {
    if (matchesNothing(condition)) return [];
    // アイテムごとに表示順が最小の画像
    const firstOrder = this.db
      .select({ itemId: itemImages.itemId, sortOrder: sql<number>`MIN(${itemImages.sortOrder})`.as('first_order') })
      .from(itemImages)
      .where(whereOf(condition))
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

  /**
   * {@inheritDoc ItemImageRepository.create}
   */
  async create(images: readonly ItemImage[]): Promise<void> {
    if (images.length === 0) return;
    await this.db.insert(itemImages).values(images.map((image) => columnValues(itemImages, image)));
  }

  /**
   * {@inheritDoc ItemImageRepository.deleteByCondition}
   */
  async deleteByCondition(condition: ItemImageCondition): Promise<void> {
    if (matchesNothing(condition)) return;
    await this.db.delete(itemImages).where(whereOf(condition));
  }

  /**
   * {@inheritDoc ItemImageRepository.updateSortOrders}
   */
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
