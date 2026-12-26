/**
 * トランザクション（#15・#33）。usecase が複数のリポジトリの更新を 1 つにまとめるときに使う。
 * fn の中で呼んだリポジトリは、同じトランザクションで動く。fn が例外を投げたら、すべて取り消す。
 * 入れ子にしたときは、外側のトランザクションをそのまま使う。
 */
export interface TransactionRunner {
  run<T>(fn: () => Promise<T>): Promise<T>;
}
