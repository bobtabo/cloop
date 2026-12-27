/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { and, eq, sql } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { ConflictError } from '../../../src/errors/conflict-error';
import { NotFoundError } from '../../../src/errors/not-found-error';
import { connectTestDatabase, truncateAll } from '../../integration/integration-helpers';
import { items, userProviders, users, wearRecordItems, wearRecords } from '../../../src/infrastructure/model';
import { DrizzleTransactionRunner } from '../../../src/infrastructure/persistence/drizzle-transaction-runner';
import { isDuplicateEntry, isForeignKeyViolation } from '../../../src/infrastructure/persistence/errors';
import { updateWithVersion } from '../../../src/infrastructure/persistence/optimistic-lock';

const database = connectTestDatabase();
const { db } = database;
const transactions = new DrizzleTransactionRunner(db);

afterAll(() => database.close());
beforeEach(() => truncateAll(database.pool));

const createUser = async (id: number) => {
  await db.insert(users).values({ id });
  return id;
};
const createItem = async (userId: number, name = 'ニット') => {
  const [result] = await db.insert(items).values({ userId, name, category: 'tops' });
  return result.insertId;
};

describe('マイグレーション', () => {
  it('空の DB から全マイグレーションを適用し、DBML のテーブルがある', async () => {
    const [rows] = (await db.execute(
      sql`SELECT table_name AS name FROM information_schema.tables WHERE table_schema = DATABASE() ORDER BY table_name`,
    )) as unknown as [{ name: string }[]];
    expect(rows.map((row) => row.name)).toEqual(
      expect.arrayContaining([
        '__drizzle_migrations',
        'item_images',
        'item_products',
        'items',
        'user_providers',
        'user_settings',
        'users',
        'wear_record_items',
        'wear_records',
      ]),
    );
  });

  it('接続のタイムゾーンは日本時間（+09:00）', async () => {
    const [rows] = (await db.execute(sql`SELECT @@session.time_zone AS tz`)) as unknown as [{ tz: string }[]];
    expect(rows[0]?.tz).toBe('+09:00');
    await createUser(1);
    const [user] = await db.select().from(users).where(eq(users.id, 1));
    // 日本時間で保存した日時を、正しい時刻（Date）として読める
    expect(Math.abs((user?.createdAt.getTime() ?? 0) - Date.now())).toBeLessThan(60_000);
  });
});

describe('日時の保存', () => {
  it('Date を日本時間で保存し、同じ時刻として読む', async () => {
    await createUser(1);
    const id = await createItem(1);
    const deletedAt = new Date('2026-12-24T00:00:00.000Z');
    await db.update(items).set({ deletedAt }).where(eq(items.id, id));
    const [rows] = (await db.execute(
      sql`SELECT DATE_FORMAT(deleted_at, '%Y-%m-%d %H:%i:%s') AS saved FROM items WHERE id = ${id}`,
    )) as unknown as [{ saved: string }[]];
    expect(rows[0]?.saved).toBe('2026-12-24 09:00:00');
    const [item] = await db.select().from(items).where(eq(items.id, id));
    expect(item?.deletedAt?.toISOString()).toBe('2026-12-24T00:00:00.000Z');
  });
});

describe('DrizzleTransactionRunner', () => {
  it('fn が成功したら確定し、リポジトリは同じトランザクションを使う', async () => {
    await transactions.run(async () => {
      await transactions.executor().insert(users).values({ id: 1 });
      await transactions.executor().insert(items).values({ userId: 1, name: 'ニット', category: 'tops' });
    });
    expect(await db.select().from(items)).toHaveLength(1);
  });

  it('fn が例外を投げたら、すべて取り消す', async () => {
    await expect(
      transactions.run(async () => {
        await transactions.executor().insert(users).values({ id: 1 });
        throw new Error('途中で失敗');
      }),
    ).rejects.toThrow('途中で失敗');
    expect(await db.select().from(users)).toHaveLength(0);
  });

  it('入れ子は外側のトランザクションを使い、外側の失敗で内側も取り消す', async () => {
    await expect(
      transactions.run(async () => {
        await transactions.run(async () => {
          await transactions.executor().insert(users).values({ id: 1 });
        });
        throw new Error('外側で失敗');
      }),
    ).rejects.toThrow();
    expect(await db.select().from(users)).toHaveLength(0);
  });

  it('トランザクションの外では DB に直接投げる', () => {
    expect(transactions.executor()).toBe(db);
  });
});

describe('updateWithVersion', () => {
  it('version が一致したら更新し、version を 1 増やす', async () => {
    await createUser(1);
    const id = await createItem(1);
    await updateWithVersion(db, items, {
      where: and(eq(items.id, id), eq(items.userId, 1))!,
      version: 0,
      set: { name: '新しい名前' },
    });
    const [item] = await db.select().from(items).where(eq(items.id, id));
    expect(item).toMatchObject({ name: '新しい名前', version: 1 });
  });

  it('version が古ければ 409（version_conflict）', async () => {
    await createUser(1);
    const id = await createItem(1);
    const where = and(eq(items.id, id), eq(items.userId, 1))!;
    await updateWithVersion(db, items, { where, version: 0, set: { name: '1 回目' } });
    const error = await updateWithVersion(db, items, { where, version: 0, set: { name: '2 回目' } }).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(ConflictError);
    expect((error as ConflictError).code).toBe('version_conflict');
    const [item] = await db.select().from(items).where(eq(items.id, id));
    expect(item?.name).toBe('1 回目');
  });

  it('無い行・ほかのユーザーの行は 404（not_found）', async () => {
    await createUser(1);
    await createUser(2);
    const id = await createItem(1);
    await expect(
      updateWithVersion(db, items, {
        where: and(eq(items.id, 999), eq(items.userId, 1))!,
        version: 0,
        set: { name: 'x' },
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      updateWithVersion(db, items, {
        where: and(eq(items.id, id), eq(items.userId, 2))!,
        version: 0,
        set: { name: 'x' },
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('トランザクションの中でも使える（取り消すと更新も戻る）', async () => {
    await createUser(1);
    const id = await createItem(1);
    await expect(
      transactions.run(async () => {
        await updateWithVersion(transactions.executor(), items, {
          where: and(eq(items.id, id), eq(items.userId, 1))!,
          version: 0,
          set: { name: '取り消される' },
        });
        throw new Error('失敗');
      }),
    ).rejects.toThrow();
    const [item] = await db.select().from(items).where(eq(items.id, id));
    expect(item).toMatchObject({ name: 'ニット', version: 0 });
  });
});

describe('DB の制約（最後の守り）', () => {
  it('ほかのユーザーのアイテムを着用履歴に紐付けられない（複合外部キー）', async () => {
    await createUser(1);
    await createUser(2);
    const otherItem = await createItem(2);
    const [record] = await db.insert(wearRecords).values({ userId: 1, wornOn: '2026-12-24', region: 'tokyo' });
    const error = await db
      .insert(wearRecordItems)
      .values({ wearRecordId: record.insertId, itemId: otherItem, userId: 1, itemName: 'x', itemCategory: 'tops' })
      .catch((caught: unknown) => caught);
    expect(isForeignKeyViolation(error)).toBe(true);
    expect(isDuplicateEntry(error)).toBe(false);
  });

  it('一意の制約の違反を見分けられる', async () => {
    await createUser(1);
    await createUser(2);
    await db.insert(userProviders).values({ userId: 1, provider: 'google', providerUserId: 'sub-1' });
    const error = await db
      .insert(userProviders)
      .values({ userId: 2, provider: 'google', providerUserId: 'sub-1' })
      .catch((caught: unknown) => caught);
    expect(isDuplicateEntry(error)).toBe(true);
  });

  it('ユーザーを削除すると、関連するデータも消える（退会。ON DELETE CASCADE）', async () => {
    await createUser(1);
    await createItem(1);
    await db.insert(userProviders).values({ userId: 1, provider: 'google', providerUserId: 'sub-1' });
    await db.delete(users).where(eq(users.id, 1));
    expect(await db.select().from(items)).toHaveLength(0);
    expect(await db.select().from(userProviders)).toHaveLength(0);
  });
});
