import { Category, Color, Thickness } from '@cloop/shared';
import { and, eq, inArray, isNull, or, type SQL, sql } from 'drizzle-orm';

import type { ItemCondition } from '../../domain/item/condition/item-condition';
import { Item } from '../../domain/item/entity/item';
import type { ItemRepository } from '../../domain/item/repository/item-repository';
import type { ItemSort } from '../../domain/item/valueobject/item-cursor';
import { items, wearRecordItems, wearRecords } from '../model';
import { type ConditionEntry, conditionWhere } from './condition-where';
import type { DrizzleTransactionRunner } from './database';
import { enumOrNull } from './enum';
import { updateWithVersion } from './optimistic-lock';

type ItemRow = typeof items.$inferSelect;

/** 行をエンティティにする。 */
function toEntity(row: ItemRow): Item {
  const category = enumOrNull(Category, row.category, 'items.category');
  if (category === null) throw new Error('items.category がありません');
  return new Item({
    id: row.id,
    userId: row.userId,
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
    isFavorite: row.isFavorite,
    version: row.version,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  });
}

/** 属性の列。 */
const attributeColumns = (item: Item) => ({
  name: item.name,
  category: item.category,
  color: item.color,
  pattern: item.pattern,
  material: item.material,
  thickness: item.thickness,
  size: item.size,
  brand: item.brand,
  purchasePrice: item.purchasePrice,
  purchaseDate: item.purchaseDate,
  purchaseShop: item.purchaseShop,
  memo: item.memo,
});

/**
 * 外側の items の ID（相関副問い合わせ用）。Drizzle は 1 つのテーブルの SELECT で列のテーブル名を省くため、
 * 副問い合わせの中では、テーブル名を付けて書く（省くと副問い合わせの中のテーブルの id になる）。
 */
const outerItemId = sql`${sql.identifier('items')}.${sql.identifier('id')}`;

/** 最終着用日の副問い合わせ（並び替えだけに使う）。 */
const lastWornOnSql = sql<string | null>`(
  SELECT DATE_FORMAT(MAX(${wearRecords.wornOn}), '%Y-%m-%d')
  FROM ${wearRecordItems}
  JOIN ${wearRecords} ON ${wearRecords.id} = ${wearRecordItems.wearRecordId}
  WHERE ${wearRecordItems.itemId} = ${outerItemId}
)`;

/** 並び替えの値（ItemCursor の値と同じ。未着用の最終着用日は空文字）。 */
const sortValueSql = (sort: ItemSort): SQL<string> => {
  switch (sort) {
    case 'created_at':
      return sql<string>`DATE_FORMAT(${items.createdAt}, '%Y-%m-%d %H:%i:%s')`;
    case 'name':
      return sql<string>`${items.name}`;
    case 'last_worn_on':
      return sql<string>`COALESCE(${lastWornOnSql}, '')`;
  }
};

/** 保存するアイテムの行（本人の、論理削除されていないもの）。 */
const ownedActive = (item: Item) =>
  and(eq(items.id, item.requiredId), eq(items.userId, item.userId), isNull(items.deletedAt))!;

/** Condition の、テーブルの列の項目（論理削除済みは、条件にかかわらず含めない）。 */
const entriesOf = (condition: ItemCondition): ConditionEntry[] => [
  [items.id, condition.id],
  [items.userId, condition.userId],
  [items.name, condition.name],
  [items.category, condition.category],
  [items.color, condition.color],
  [items.pattern, condition.pattern],
  [items.material, condition.material],
  [items.thickness, condition.thickness],
  [items.size, condition.size],
  [items.brand, condition.brand],
  [items.purchasePrice, condition.purchasePrice],
  [items.purchaseDate, condition.purchaseDate],
  [items.purchaseShop, condition.purchaseShop],
  [items.memo, condition.memo],
  [items.isFavorite, condition.isFavorite],
  [items.version, condition.version],
  [items.createdAt, condition.createdAt],
  [items.updatedAt, condition.updatedAt],
];

/** テーブルの列にない条件（カテゴリーのいずれか・キーワード）。 */
function searchFilters(condition: ItemCondition): SQL[] {
  const filters: SQL[] = [isNull(items.deletedAt)];
  if (condition.categories.length > 0) filters.push(inArray(items.category, [...condition.categories]));
  const pattern = condition.keywordPattern();
  if (pattern !== null) {
    filters.push(
      or(
        sql`${items.name} LIKE ${pattern}`,
        sql`${items.brand} LIKE ${pattern}`,
        sql`${items.material} LIKE ${pattern}`,
        sql`${items.memo} LIKE ${pattern}`,
      )!,
    );
  }
  return filters;
}

/** アイテム（items）の DB のリポジトリ。 */
export class DrizzleItemRepository implements ItemRepository {
  constructor(private readonly transactions: DrizzleTransactionRunner) {}

  private get db() {
    return this.transactions.executor();
  }

  async findById(condition: ItemCondition): Promise<Item | null> {
    const [row] = await this.db
      .select()
      .from(items)
      .where(conditionWhere(entriesOf(condition), searchFilters(condition)))
      .limit(1);
    return row ? toEntity(row) : null;
  }

  async findByCondition(condition: ItemCondition): Promise<Item[]> {
    const sortValue = sortValueSql(condition.sort);
    const descending = condition.sortType === 'desc';
    const filters = searchFilters(condition);
    if (condition.after) {
      // キーセット方式：前のページの最後の行（並び替えの値・ID）より後ろだけを読む
      const { value, id } = condition.after;
      filters.push(
        descending
          ? sql`(${sortValue} < ${value} OR (${sortValue} = ${value} AND ${items.id} < ${id}))`
          : sql`(${sortValue} > ${value} OR (${sortValue} = ${value} AND ${items.id} > ${id}))`,
      );
    }
    const direction = descending ? sql`DESC` : sql`ASC`;
    const query = this.db
      .select()
      .from(items)
      .where(conditionWhere(entriesOf(condition), filters))
      .orderBy(sql`${sortValue} ${direction}`, sql`${items.id} ${direction}`);
    const rows = condition.limit === null ? await query : await query.limit(condition.limit + 1);
    return rows.map(toEntity);
  }

  async create(item: Item): Promise<Item> {
    const [result] = await this.db.insert(items).values({
      userId: item.userId,
      ...attributeColumns(item),
      isFavorite: item.isFavorite,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    });
    return new Item({ ...item, id: result.insertId });
  }

  async update(item: Item, version: number): Promise<void> {
    // ほかのユーザーの・論理削除済みは 404、version の違いは 409（updatedAt は updateWithVersion が入れる）
    await updateWithVersion(this.db, items, {
      where: ownedActive(item),
      version,
      set: { ...attributeColumns(item), deletedAt: item.deletedAt },
    });
  }

  async updateFavorite(item: Item): Promise<void> {
    await this.db.update(items).set({ isFavorite: item.isFavorite }).where(ownedActive(item));
  }
}
