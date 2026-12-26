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
  /** キーが残っているときだけ、値と保持期間を置き換える（不可分。消したキーを作り直さない）。置き換えたら true。 */
  replace(key: string, value: unknown, ttlSeconds: number): Promise<boolean>;
  delete(...keys: string[]): Promise<void>;
}

/** ユーザーに紐づくキーの削除（退会時。#23・#30）。 */
export interface UserCacheCleaner {
  /** 用途（省略するとすべての用途）のキーを消し、消した数を返す。 */
  deleteUserKeys(userId: number, purposes?: readonly string[]): Promise<number>;
}
