import { Category, Color, Thickness } from '@cloop/shared';
import { and, eq, isNull, or, type SQL, sql } from 'drizzle-orm';

import type { ItemCondition } from '../../domain/item/condition/item-condition';
import { Item } from '../../domain/item/entity/item';
import type { ItemRepository } from '../../domain/item/repository/item-repository';
import type { ItemSort } from '../../domain/item/valueobject/item-cursor';
import { items, wearRecordItems, wearRecords } from '../model';
import { columnValues } from '../../support/repositories/column-values';
import { conditionWhere, matchesNothing } from '../../support/repositories/condition-where';
import { enumOf, enumOrNull } from '../../support/enums/enum-guard';
import type { DrizzleTransactionRunner } from './drizzle-transaction-runner';
import { updateWithVersion } from './optimistic-lock';

type ItemRow = typeof items.$inferSelect;

/** 行をエンティティにする。 */
const toEntity = (row: ItemRow): Item =>
  new Item({
    ...row,
    category: enumOf(Category, row.category, 'items.category'),
    color: enumOrNull(Color, row.color, 'items.color'),
    thickness: enumOrNull(Thickness, row.thickness, 'items.thickness'),
  });

/** 保存する属性の列（持ち主・お気に入り・version・日時は、それぞれの保存で扱う）。 */
const attributeColumns = (item: Item) => columnValues(items, item.attributes(), []);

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

/** Condition の項目で絞る（カテゴリーは「いずれか」。論理削除済みは、条件にかかわらず含めない）。 */
const whereOf = (condition: ItemCondition, extra: readonly SQL[]) =>
  conditionWhere(items, condition, { convert: { categories: 'category' }, extra: [isNull(items.deletedAt), ...extra] });

/** テーブルの列にない条件（キーワード）。 */
function searchFilters(condition: ItemCondition): SQL[] {
  const filters: SQL[] = [];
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
      .where(whereOf(condition, searchFilters(condition)))
      .limit(1);
    return row ? toEntity(row) : null;
  }

  async findByCondition(condition: ItemCondition): Promise<Item[]> {
    if (matchesNothing(condition)) return [];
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
      .where(whereOf(condition, filters))
      .orderBy(sql`${sortValue} ${direction}`, sql`${items.id} ${direction}`);
    const rows = condition.limit === null ? await query : await query.limit(condition.limit + 1);
    return rows.map(toEntity);
  }

  async create(item: Item): Promise<Item> {
    const [result] = await this.db.insert(items).values(columnValues(items, item));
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
