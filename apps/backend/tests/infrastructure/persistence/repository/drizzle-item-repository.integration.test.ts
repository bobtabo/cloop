/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { ConflictError } from '../../../../src/errors/conflict-error';
import { NotFoundError } from '../../../../src/errors/not-found-error';
import { ItemCondition } from '../../../../src/domain/item/condition/item-condition';
import { Item, type ItemAttributes } from '../../../../src/domain/item/entity/item';
import { ItemCursor, type ItemSort, type SortType } from '../../../../src/domain/item/valueobject/item-cursor';
import { connectTestDatabase, truncateAll } from '../../../integration/integration-helpers';
import { users, wearRecordItems, wearRecords } from '../../../../src/infrastructure/model';
import { DrizzleTransactionRunner } from '../../../../src/infrastructure/persistence/drizzle-transaction-runner';
import { DrizzleItemRepository } from '../../../../src/infrastructure/persistence/repository/drizzle-item-repository';

const database = connectTestDatabase();
const { db } = database;
const transactions = new DrizzleTransactionRunner(db);
const repository = new DrizzleItemRepository(transactions);

afterAll(() => database.close());
beforeEach(async () => {
  await truncateAll(database.pool);
  await db.insert(users).values([{ id: 1 }, { id: 2 }]);
});

const attributes = (overrides: Partial<ItemAttributes> = {}): ItemAttributes => ({
  name: 'ニット',
  category: 'tops',
  color: null,
  pattern: null,
  material: null,
  thickness: null,
  size: null,
  brand: null,
  purchasePrice: null,
  purchaseDate: null,
  purchaseShop: null,
  memo: null,
  ...overrides,
});
const now = new Date('2026-12-26T10:00:00+09:00');

const create = (overrides: Partial<ItemAttributes> = {}, userId = 1) =>
  repository.create(Item.create(userId, attributes(overrides), now));

const condition = (overrides: ConstructorParameters<typeof ItemCondition>[0] = {}) =>
  new ItemCondition({ userId: 1, limit: 10, ...overrides });

/** 着用履歴を入れる（最終着用日の並び替えの確認用）。 */
async function wear(itemId: number, wornOn: string) {
  const [record] = await db.insert(wearRecords).values({ userId: 1, wornOn, region: 'tokyo' });
  await db
    .insert(wearRecordItems)
    .values({ wearRecordId: record.insertId, itemId, userId: 1, itemName: 'n', itemCategory: 'tops' });
}

/** すべてのページをカーソルでたどる（カーソルの値は ItemCursor で作る）。 */
async function allPages(sort: ItemSort, sortType: SortType, lastWornOn: Map<number, string> = new Map()) {
  const limit = 2;
  const ids: number[] = [];
  let after: ItemCursor | null = null;
  for (;;) {
    const rows = await repository.findByCondition(condition({ sort, sortType, limit, after }));
    const page = rows.slice(0, limit);
    ids.push(...page.map((row) => row.requiredId));
    if (rows.length <= limit) return ids;
    const last = page.at(-1)!;
    after = ItemCursor.of(sort, sortType, last, lastWornOn.get(last.requiredId) ?? null);
  }
}

describe('DrizzleItemRepository', () => {
  it('アイテム ID のいずれかで探す（論理削除済み・ほかのユーザーのアイテムは含めない）', async () => {
    const a = await create({ name: 'a' });
    const b = await create({ name: 'b' });
    const other = await create({ name: 'c' }, 2);
    b.softDelete(now);
    await repository.update(b, 0);
    const found = await repository.findByCondition(
      condition({ ids: [a.requiredId, b.requiredId, other.requiredId], limit: null }),
    );
    expect(found.map((item) => item.requiredId)).toEqual([a.requiredId]);
    expect(await repository.findByCondition(condition({ ids: [] }))).toEqual([]);
  });

  it('共有ロックで読んだ行は、トランザクションが終わるまでほかの接続から更新できない', async () => {
    const a = await create({ name: 'a' });
    const other = await database.pool.getConnection();
    try {
      await other.query('SET SESSION innodb_lock_wait_timeout = 1');
      const update = () => other.query('UPDATE items SET name = ? WHERE id = ?', ['b', a.requiredId]);
      await transactions.run(async () => {
        const found = await repository.findByCondition(condition({ ids: [a.requiredId], limit: null, forShare: true }));
        expect(found.map((item) => item.requiredId)).toEqual([a.requiredId]);
        await expect(update()).rejects.toThrow(/Lock wait timeout/);
      });
      await expect(update()).resolves.toBeDefined();
    } finally {
      // プールに返す前に、ロック待ちの時間を元に戻す（ほかのテストに持ち越さない）
      await other.query('SET SESSION innodb_lock_wait_timeout = DEFAULT');
      other.release();
    }
  });

  it('登録した属性を読み、ほかのユーザーのアイテムは見つからない', async () => {
    const item = await create({ color: 'blue', purchaseDate: '2026-12-01', purchasePrice: 3990, memo: '1行目\n2行目' });
    expect(await repository.findById(new ItemCondition({ userId: 1, id: item.requiredId }))).toMatchObject({
      name: 'ニット',
      color: 'blue',
      purchaseDate: '2026-12-01',
      purchasePrice: 3990,
      memo: '1行目\n2行目',
      isFavorite: false,
      version: 0,
      createdAt: now,
      deletedAt: null,
    });
    expect(await repository.findById(new ItemCondition({ userId: 2, id: item.requiredId }))).toBeNull();
  });

  it('キーセット方式で、並び替えの値が同じ行も漏れなく・重ならずに読む（カーソルの値は DB の並び替えと同じ）', async () => {
    const ids: number[] = [];
    for (const name of ['b', 'a', 'c', 'a', 'b']) ids.push((await create({ name })).requiredId);
    await wear(ids[0]!, '2026-12-01');
    await wear(ids[2]!, '2026-12-05');
    const lastWornOn = new Map([
      [ids[0]!, '2026-12-01'],
      [ids[2]!, '2026-12-05'],
    ]);

    expect(await allPages('created_at', 'desc')).toEqual([5, 4, 3, 2, 1]);
    expect(await allPages('name', 'asc')).toEqual([2, 4, 1, 5, 3]);
    expect(await allPages('name', 'desc')).toEqual([3, 5, 1, 4, 2]);
    // 未着用は、昇順で先・降順で後
    expect(await allPages('last_worn_on', 'desc', lastWornOn)).toEqual([3, 1, 5, 4, 2]);
    expect(await allPages('last_worn_on', 'asc', lastWornOn)).toEqual([2, 4, 5, 1, 3]);
  });

  it('キーワードは名前・ブランド・素材・メモの部分一致で、% と _ はそのままの文字として探す', async () => {
    await create({ name: 'ブルーのニット' });
    await create({ name: 'デニム', brand: 'ACME_JEANS' });
    await create({ name: 'シャツ', memo: '綿 100%' });
    await create({ name: 'コート', material: 'ウール', category: 'outer' });
    await create({ name: '100円の靴下', category: 'accessories' });
    const names = async (overrides: ConstructorParameters<typeof ItemCondition>[0]) =>
      (await repository.findByCondition(condition({ sort: 'name', sortType: 'asc', ...overrides }))).map(
        (row) => row.name,
      );
    expect(await names({ keyword: 'ニット' })).toEqual(['ブルーのニット']);
    expect(await names({ keyword: 'acme_' })).toEqual(['デニム']);
    expect(await names({ keyword: '_' })).toEqual(['デニム']);
    expect(await names({ keyword: '100%' })).toEqual(['シャツ']);
    expect(await names({ keyword: 'ウール' })).toEqual(['コート']);
    expect(await names({ categories: ['outer', 'accessories'] })).toEqual(['100円の靴下', 'コート']);
  });

  it('属性を楽観排他ロックで保存し、ほかのユーザーのアイテムは 404', async () => {
    const item = await create();
    item.changeAttributes(attributes({ name: '新しい名前' }), now);
    await repository.update(item, 0);
    expect(await repository.findById(new ItemCondition({ userId: 1, id: item.requiredId }))).toMatchObject({
      name: '新しい名前',
      version: 1,
    });
    await expect(repository.update(item, 0)).rejects.toBeInstanceOf(ConflictError);
    const foreign = new Item({ ...item, userId: 2 });
    await expect(repository.update(foreign, 1)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('お気に入りは version を変えず、論理削除後は見つからない', async () => {
    const item = await create();
    item.isFavorite = true;
    await repository.updateFavorite(item);
    expect(await repository.findById(new ItemCondition({ userId: 1, id: item.requiredId }))).toMatchObject({
      isFavorite: true,
      version: 0,
    });
    expect(await repository.findByCondition(condition({ isFavorite: true }))).toHaveLength(1);

    item.softDelete(now);
    await expect(repository.update(item, 5)).rejects.toBeInstanceOf(ConflictError);
    await repository.update(item, 0);
    expect(await repository.findById(new ItemCondition({ userId: 1, id: item.requiredId }))).toBeNull();
    expect(await repository.findByCondition(condition())).toHaveLength(0);
    await expect(repository.update(item, 1)).rejects.toBeInstanceOf(NotFoundError);
  });
});
