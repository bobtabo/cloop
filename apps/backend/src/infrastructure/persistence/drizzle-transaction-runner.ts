import { AsyncLocalStorage } from 'node:async_hooks';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { Database, Executor, Transaction } from './database';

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
