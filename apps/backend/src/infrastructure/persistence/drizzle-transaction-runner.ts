/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

import { AsyncLocalStorage } from 'node:async_hooks';
import type { TransactionRunner } from '../../support/database/transaction-runner';
import type { Database, Executor, Transaction } from './database';

/**
 * トランザクションを AsyncLocalStorage で持ち回るクラスです（#15）。
 *
 * UseCase は TransactionRunner.run だけを使い、Drizzle を知りません。
 * リポジトリは executor() でクエリの投げ先を取り、トランザクションの中なら同じトランザクションを使います。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export class DrizzleTransactionRunner implements TransactionRunner {
  private readonly storage = new AsyncLocalStorage<Transaction>();

  /**
   * コンストラクタです。
   *
   * @param db - Drizzle の DB
   */
  constructor(private readonly db: Database) {}

  /**
   * {@inheritDoc TransactionRunner.run}
   */
  run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.storage.getStore()) {
      // 入れ子は外側のトランザクションをそのまま使う（途中だけを取り消すことはしない）
      return fn();
    }
    return this.db.transaction((tx) => this.storage.run(tx, fn));
  }

  /**
   * いまのクエリの投げ先を返します。
   *
   * @returns トランザクションの中ならトランザクション、外なら DB
   */
  executor(): Executor {
    return this.storage.getStore() ?? this.db;
  }
}
