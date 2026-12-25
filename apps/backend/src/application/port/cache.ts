/**
 * キャッシュ（#23。実装は Valkey）。失われても再取得・再実行で戻せるデータだけを置く。
 * - すべてのキーに保持期間（ttlSeconds）を設ける（保持期間のないキーは作らない）
 * - 値は JSON にして保持する
 * - 使えないとき（接続の失敗・タイムアウト）は例外（ExternalServiceError）を投げる。
 *   キャッシュなしで続けられる用途は optionalCache で包む
 */
export interface Cache {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  delete(...keys: string[]): Promise<void>;
}

/** ユーザーに紐づくキーの削除（退会時。#23・#30）。 */
export interface UserCacheCleaner {
  deleteUserKeys(userId: number): Promise<number>;
}
