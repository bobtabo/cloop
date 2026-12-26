import { AsyncLocalStorage } from 'node:async_hooks';

import { drizzle, type MySql2Database } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';

import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { Config } from '../config';
import * as schema from '../model';
import { connectionOptions, SESSION_TIME_ZONE_SQL } from './connection';

export type Schema = typeof schema;
export type Database = MySql2Database<Schema>;
/** トランザクションの中のハンドル（db.transaction のコールバックの引数）。 */
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
/** クエリを投げる先（トランザクションの中ならトランザクション、外なら DB）。 */
export type Executor = Database | Transaction;

/**
 * DB に接続する（#20・#22）。
 * - 日時は日本時間で保存する（接続のタイムゾーンを +09:00 にする。#20 の記述規約）
 * - Lambda は実行環境ごとに 1 つずつリクエストを処理するため、接続の数を少なくする
 */
export function createDatabase(config: Config['db'], options: { connectionLimit?: number } = {}) {
  const pool = mysql.createPool({
    ...connectionOptions(config),
    connectionLimit: options.connectionLimit ?? 2,
    enableKeepAlive: true,
  });
  // 新しい接続を張るたびに、セッションのタイムゾーンを日本時間にする（#20）
  pool.pool.on('connection', (connection) => {
    connection.query(SESSION_TIME_ZONE_SQL);
  });
  const db = drizzle(pool, { schema, mode: 'default' });
  return { db, pool, close: () => pool.end() };
}

/**
 * トランザクションを AsyncLocalStorage で持ち回る（#15）。
 * usecase は TransactionRunner.run だけを使い、Drizzle を知らない。
 * リポジトリは executor() でクエリの投げ先を取り、トランザクションの中なら同じトランザクションを使う。
 */
export class DrizzleTransactionRunner implements TransactionRunner {
  private readonly storage = new AsyncLocalStorage<Transaction>();

  constructor(private readonly db: Database) {}

  run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.storage.getStore()) {
      // 入れ子は外側のトランザクションをそのまま使う（途中だけを取り消すことはしない）
      return fn();
    }
    return this.db.transaction((tx) => this.storage.run(tx, fn));
  }

  /** いまのクエリの投げ先。 */
  executor(): Executor {
    return this.storage.getStore() ?? this.db;
  }
}
