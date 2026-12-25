/**
 * 回数制限の数え先（#29。実装は Valkey）。
 * hit は、キーの回数を 1 増やして、増やした後の回数を返す。最初の 1 回でキーに保持期間（windowSeconds）を設ける。
 * 使えないとき（接続の失敗など）は例外を投げる。呼び出し側は制限を確かめずに処理を続ける（#29・#23）。
 */
export interface RateLimitStore {
  hit(key: string, windowSeconds: number): Promise<number>;
}
