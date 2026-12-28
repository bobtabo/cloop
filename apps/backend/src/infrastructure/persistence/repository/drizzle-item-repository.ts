/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { Category, Color, Thickness } from '@cloop/shared';
import { and, eq, isNull, or, type SQL, sql } from 'drizzle-orm';

import type { ItemCondition } from '../../../domain/item/condition/item-condition';
import { Item } from '../../../domain/item/entity/item';
import type { ItemRepository } from '../../../domain/item/repository/item-repository';
import type { ItemSort } from '../../../domain/item/valueobject/item-cursor';
import { items, wearRecordItems, wearRecords } from '../../model';
import { columnValues } from '../column-values';
import { conditionWhere, matchesNothing } from '../condition-where';
import { enumOf, enumOrNull } from '../../../support/enums/enum-guard';
import type { DrizzleTransactionRunner } from '../drizzle-transaction-runner';
import { updateWithVersion } from '../optimistic-lock';

type ItemRow = typeof items.$inferSelect;

/**
 * 行をエンティティにします。
 *
 * @param row - items の行
 * @returns アイテムのエンティティ
 */
const toEntity = (row: ItemRow): Item =>
  new Item({
    ...row,
    category: enumOf(Category, row.category, 'items.category'),
    color: enumOrNull(Color, row.color, 'items.color'),
    thickness: enumOrNull(Thickness, row.thickness, 'items.thickness'),
  });

/**
 * 保存する属性の列を返します（持ち主・お気に入り・version・日時は、それぞれの保存で扱います）。
 *
 * @param item - アイテム
 * @returns 属性の列の値
 */
const attributeColumns = (item: Item) => columnValues(items, item.attributes(), []);

/**
 * 外側の items の ID（相関副問い合わせ用）。
 * Drizzle は 1 つのテーブルの SELECT で列のテーブル名を省くため、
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

/**
 * 並び替えの値の SQL を作ります（ItemCursor の値と同じ、未着用の最終着用日は空文字）。
 *
 * @param sort - 並び順の項目
 * @returns 並び替えの値の SQL
 */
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

/**
 * 保存するアイテムの行（本人の、論理削除されていないもの）の条件を作ります。
 *
 * @param item - アイテム
 * @returns WHERE の条件
 */
const ownedActive = (item: Item) =>
  and(eq(items.id, item.requiredId), eq(items.userId, item.userId), isNull(items.deletedAt))!;

/**
 * Condition の項目で絞る条件を作ります（カテゴリーは「いずれか」、論理削除済みは、条件にかかわらず含めません）。
 *
 * @param condition - 検索条件
 * @param extra - 足す条件
 * @returns WHERE の条件
 */
const whereOf = (condition: ItemCondition, extra: readonly SQL[]) =>
  conditionWhere(items, condition, {
    convert: { ids: 'id', categories: 'category' },
    extra: [isNull(items.deletedAt), ...extra],
  });

/**
 * テーブルの列にない条件（キーワード）を作ります。
 *
 * @param condition - 検索条件
 * @returns 条件の一覧
 */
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

/**
 * アイテム（items）の DB の Repository クラスです。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleItemRepository implements ItemRepository {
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
   * {@inheritDoc ItemRepository.findById}
   */
  async findById(condition: ItemCondition): Promise<Item | null> {
    const [row] = await this.db
      .select()
      .from(items)
      .where(whereOf(condition, searchFilters(condition)))
      .limit(1);
    return row ? toEntity(row) : null;
  }

  /**
   * {@inheritDoc ItemRepository.findByCondition}
   */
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
    const limited = condition.limit === null ? query : query.limit(condition.limit + 1);
    const rows = condition.forShare ? await limited.for('share') : await limited;
    return rows.map(toEntity);
  }

  /**
   * {@inheritDoc ItemRepository.create}
   */
  async create(item: Item): Promise<Item> {
    const [result] = await this.db.insert(items).values(columnValues(items, item));
    return new Item({ ...item, id: result.insertId });
  }

  /**
   * {@inheritDoc ItemRepository.update}
   */
  async update(item: Item, version: number): Promise<void> {
    // ほかのユーザーの・論理削除済みは 404、version の違いは 409（updatedAt は updateWithVersion が入れる）
    await updateWithVersion(this.db, items, {
      where: ownedActive(item),
      version,
      set: { ...attributeColumns(item), deletedAt: item.deletedAt },
    });
  }

  /**
   * {@inheritDoc ItemRepository.updateFavorite}
   */
  async updateFavorite(item: Item): Promise<void> {
    await this.db.update(items).set({ isFavorite: item.isFavorite }).where(ownedActive(item));
  }
}
