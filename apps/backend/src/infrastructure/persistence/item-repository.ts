import { Category, Color, ExternalService, Thickness } from '@cloop/shared';
import { and, asc, eq, inArray, isNull, or, type SQL, sql } from 'drizzle-orm';

import { BusinessRuleError } from '../../domain/error';
import {
  type ItemAttributes,
  type ItemDetail,
  type ItemImagePlan,
  type ItemQuery,
  type ItemRepository,
  type ItemSummaryRecord,
  likePattern,
} from '../../domain/item';
import { itemImages, itemProducts, items, wearRecordItems, wearRecords } from '../model/schema';
import type { DrizzleTransactionRunner } from './database';
import { updateWithVersion } from './optimistic-lock';

/** 並び順を入れ替えるときに、一時的に足す値（一意の制約 (item_id, sort_order) に当たらないようにする）。 */
const SORT_ORDER_SHIFT = 100;

type ItemRow = typeof items.$inferSelect;

/** DB の区分値を型に合わせる（区分値の外の値は、DB の不整合としてエラーにする）。 */
function enumOrNull<T extends string>(
  guard: { is: (value: unknown) => value is T },
  value: string | null,
  column: string,
) {
  if (value === null) return null;
  if (!guard.is(value)) throw new Error(`${column} が区分値ではありません: ${value}`);
  return value;
}

function toAttributes(row: ItemRow): ItemAttributes {
  const category = enumOrNull(Category, row.category, 'items.category');
  if (category === null) throw new Error('items.category がありません');
  return {
    name: row.name,
    category,
    color: enumOrNull(Color, row.color, 'items.color'),
    pattern: row.pattern,
    material: row.material,
    thickness: enumOrNull(Thickness, row.thickness, 'items.thickness'),
    size: row.size,
    brand: row.brand,
    purchasePrice: row.purchasePrice,
    purchaseDate: row.purchaseDate,
    purchaseShop: row.purchaseShop,
    memo: row.memo,
  };
}

const attributeColumns = (attributes: ItemAttributes) => ({
  name: attributes.name,
  category: attributes.category,
  color: attributes.color,
  pattern: attributes.pattern,
  material: attributes.material,
  thickness: attributes.thickness,
  size: attributes.size,
  brand: attributes.brand,
  purchasePrice: attributes.purchasePrice,
  purchaseDate: attributes.purchaseDate,
  purchaseShop: attributes.purchaseShop,
  memo: attributes.memo,
});

/**
 * 外側の items の ID（相関副問い合わせ用）。Drizzle は 1 つのテーブルの SELECT で列のテーブル名を省くため、
 * 副問い合わせの中では、テーブル名を付けて書く（省くと副問い合わせの中のテーブルの id になる）。
 */
const outerItemId = sql`${sql.identifier('items')}.${sql.identifier('id')}`;

/** 着用の集計（最終着用日・回数）の副問い合わせ。 */
const lastWornOnSql = sql<string | null>`(
  SELECT DATE_FORMAT(MAX(${wearRecords.wornOn}), '%Y-%m-%d')
  FROM ${wearRecordItems}
  JOIN ${wearRecords} ON ${wearRecords.id} = ${wearRecordItems.wearRecordId}
  WHERE ${wearRecordItems.itemId} = ${outerItemId}
)`;

/** 代表画像（表示順が最初の画像）のキー。 */
const representativeKeySql = sql<string | null>`(
  SELECT ${itemImages.storageKey} FROM ${itemImages}
  WHERE ${itemImages.itemId} = ${outerItemId}
  ORDER BY ${itemImages.sortOrder} LIMIT 1
)`;

/** 並び替えの値（カーソルに入れる文字列）。未着用の最終着用日は空文字にする（昇順で先、降順で後）。 */
const sortValueSql = (sort: ItemQuery['sort']): SQL<string> => {
  switch (sort) {
    case 'created_at':
      return sql<string>`DATE_FORMAT(${items.createdAt}, '%Y-%m-%d %H:%i:%s')`;
    case 'name':
      return sql<string>`${items.name}`;
    case 'last_worn_on':
      return sql<string>`COALESCE(${lastWornOnSql}, '')`;
  }
};

/** アイテムの DB のリポジトリ（#20・#32）。 */
export class DrizzleItemRepository implements ItemRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async create(
    userId: number,
    inputs: readonly (ItemAttributes & { imageKeys: readonly string[] })[],
    now: Date,
  ): Promise<number[]> {
    const ids: number[] = [];
    for (const input of inputs) {
      const [result] = await this.db
        .insert(items)
        .values({ userId, ...attributeColumns(input), createdAt: now, updatedAt: now });
      ids.push(result.insertId);
      await this.db.insert(itemImages).values(
        input.imageKeys.map((storageKey, sortOrder) => ({
          itemId: result.insertId,
          storageKey,
          sortOrder,
          createdAt: now,
        })),
      );
    }
    return ids;
  }

  async findById(userId: number, itemId: number): Promise<ItemDetail | null> {
    const [row] = await this.db
      .select()
      .from(items)
      .where(and(eq(items.id, itemId), eq(items.userId, userId), isNull(items.deletedAt)))
      .limit(1);
    if (!row) return null;
    const [images, [product], [stats]] = await Promise.all([
      this.db
        .select({ id: itemImages.id, storageKey: itemImages.storageKey })
        .from(itemImages)
        .where(eq(itemImages.itemId, itemId))
        .orderBy(asc(itemImages.sortOrder)),
      this.db.select().from(itemProducts).where(eq(itemProducts.itemId, itemId)).limit(1),
      this.db
        .select({
          count: sql<number>`COUNT(*)`.mapWith(Number),
          lastWornOn: sql<string | null>`DATE_FORMAT(MAX(${wearRecords.wornOn}), '%Y-%m-%d')`,
        })
        .from(wearRecordItems)
        .innerJoin(wearRecords, eq(wearRecords.id, wearRecordItems.wearRecordId))
        .where(and(eq(wearRecordItems.itemId, itemId), eq(wearRecordItems.userId, userId))),
    ]);
    const service = product ? enumOrNull(ExternalService, product.service, 'item_products.service') : null;
    return {
      id: row.id,
      ...toAttributes(row),
      isFavorite: row.isFavorite,
      images,
      product:
        product && service
          ? {
              service,
              productName: product.productName,
              price: product.price,
              shopName: product.shopName,
              url: product.url,
              fetchedAt: product.fetchedAt,
            }
          : null,
      lastWornOn: stats?.lastWornOn ?? null,
      wearCount: stats?.count ?? 0,
      version: row.version,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async list(userId: number, query: ItemQuery): Promise<(ItemSummaryRecord & { sortValue: string | null })[]> {
    const sortValue = sortValueSql(query.sort);
    const descending = query.sortType === 'desc';
    const conditions: (SQL | undefined)[] = [eq(items.userId, userId), isNull(items.deletedAt)];
    if (query.categories.length > 0) conditions.push(inArray(items.category, [...query.categories]));
    if (query.favoritesOnly) conditions.push(eq(items.isFavorite, true));
    if (query.keyword) {
      const pattern = likePattern(query.keyword);
      conditions.push(
        or(
          sql`${items.name} LIKE ${pattern}`,
          sql`${items.brand} LIKE ${pattern}`,
          sql`${items.material} LIKE ${pattern}`,
          sql`${items.memo} LIKE ${pattern}`,
        ),
      );
    }
    if (query.after) {
      // キーセット方式：前のページの最後の行（並び替えの値・ID）より後ろだけを読む
      const value = query.after.value ?? '';
      conditions.push(
        descending
          ? sql`(${sortValue} < ${value} OR (${sortValue} = ${value} AND ${items.id} < ${query.after.id}))`
          : sql`(${sortValue} > ${value} OR (${sortValue} = ${value} AND ${items.id} > ${query.after.id}))`,
      );
    }
    const direction = descending ? sql`DESC` : sql`ASC`;
    const rows = await this.db
      .select({
        id: items.id,
        name: items.name,
        category: items.category,
        color: items.color,
        brand: items.brand,
        isFavorite: items.isFavorite,
        imageKey: representativeKeySql,
        sortValue,
      })
      .from(items)
      .where(and(...conditions))
      .orderBy(sql`${sortValue} ${direction}`, sql`${items.id} ${direction}`)
      .limit(query.limit + 1);
    return rows.map((row) => {
      const category = enumOrNull(Category, row.category, 'items.category');
      if (category === null) throw new Error('items.category がありません');
      return {
        ...row,
        category,
        color: enumOrNull(Color, row.color, 'items.color'),
      };
    });
  }

  async update(
    userId: number,
    itemId: number,
    input: { attributes: ItemAttributes; images: ItemImagePlan; version: number },
    now: Date,
  ): Promise<{ removedKeys: string[] }> {
    const db = this.db;
    // 楽観排他ロックで属性を更新する（ほかのユーザーの・論理削除済みは 404、version の違いは 409）
    await updateWithVersion(db, items, {
      where: and(eq(items.id, itemId), eq(items.userId, userId), isNull(items.deletedAt))!,
      version: input.version,
      set: attributeColumns(input.attributes),
    });

    const current = await db
      .select({ id: itemImages.id, storageKey: itemImages.storageKey })
      .from(itemImages)
      .where(eq(itemImages.itemId, itemId));
    const currentIds = new Set(current.map((image) => image.id));
    const keptIds = input.images.flatMap((image) => (image.kind === 'existing' ? [image.id] : []));
    if (keptIds.some((id) => !currentIds.has(id))) {
      // そのアイテムの画像でない ID（トランザクションごと取り消す）
      throw new BusinessRuleError('image_not_found');
    }

    const removed = current.filter((image) => !keptIds.includes(image.id));
    if (removed.length > 0) {
      await db.delete(itemImages).where(
        and(
          eq(itemImages.itemId, itemId),
          inArray(
            itemImages.id,
            removed.map((image) => image.id),
          ),
        ),
      );
    }
    if (keptIds.length > 0) {
      // 並び順の一意の制約に当たらないよう、いったん後ろにずらしてから並べ直す
      await db
        .update(itemImages)
        .set({ sortOrder: sql`${itemImages.sortOrder} + ${SORT_ORDER_SHIFT}` })
        .where(eq(itemImages.itemId, itemId));
    }
    for (const [sortOrder, image] of input.images.entries()) {
      if (image.kind === 'existing') {
        await db.update(itemImages).set({ sortOrder }).where(eq(itemImages.id, image.id));
      } else {
        await db.insert(itemImages).values({ itemId, storageKey: image.storageKey, sortOrder, createdAt: now });
      }
    }
    return { removedKeys: removed.map((image) => image.storageKey) };
  }

  async setFavorite(userId: number, itemId: number, isFavorite: boolean): Promise<boolean> {
    const where = and(eq(items.id, itemId), eq(items.userId, userId), isNull(items.deletedAt));
    const [row] = await this.db.select({ id: items.id }).from(items).where(where).limit(1);
    if (!row) return false;
    await this.db.update(items).set({ isFavorite }).where(where);
    return true;
  }

  async softDelete(userId: number, itemId: number, version: number, now: Date): Promise<void> {
    await updateWithVersion(this.db, items, {
      where: and(eq(items.id, itemId), eq(items.userId, userId), isNull(items.deletedAt))!,
      version,
      set: { deletedAt: now },
    });
  }

  async findKeysReferencedByWearRecords(userId: number, keys: readonly string[]): Promise<Set<string>> {
    if (keys.length === 0) return new Set();
    const rows = await this.db
      .selectDistinct({ key: wearRecordItems.itemImageKey })
      .from(wearRecordItems)
      .where(and(eq(wearRecordItems.userId, userId), inArray(wearRecordItems.itemImageKey, [...keys])));
    return new Set(rows.flatMap((row) => (row.key ? [row.key] : [])));
  }
}
