/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * トランザクションのインターフェースです（#15・#33）。
 * UseCase が複数のリポジトリの更新を 1 つにまとめるときに使います。
 * 入れ子にしたときは、外側のトランザクションをそのまま使います。
 *
 * @author Satoshi Nagashiba <satoshi.nagashiba@gmail.com>
 */
export interface TransactionRunner {
  /**
   * 処理をトランザクションの中で実行します。
   * fn の中で呼んだリポジトリは、同じトランザクションで動きます。
   * fn が例外を投げたら、すべて取り消します。
   *
   * @param fn - トランザクションの中で実行する処理
   * @returns fn の戻り値
   */
  run<T>(fn: () => Promise<T>): Promise<T>;
}
