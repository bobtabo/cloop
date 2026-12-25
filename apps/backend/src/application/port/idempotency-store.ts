/** 冪等キーで保持する、最初のリクエストの結果。 */
export type StoredResponse = {
  status: number;
  contentType: string | null;
  body: string;
};

/** 冪等キーの状態。started は「このリクエストが最初で、処理を始めてよい」。 */
export type IdempotencyBeginResult =
  { state: 'started' } | { state: 'processing' } | { state: 'completed'; response: StoredResponse };

/**
 * 冪等キーの保持先（#33「二重送信の防止」。実装は Valkey）。
 * - begin：キーが無ければ「処理中」として保持期間（lockSeconds）付きで置き、started を返す（SET NX）。
 *   あれば、処理中か、保持した結果を返す。
 * - complete：結果を保持期間（ttlSeconds）付きで置き換える。
 * - release：処理に失敗したとき、キーを消して再試行できるようにする。
 * 使えないときは例外を投げる。呼び出し側は冪等キーを確かめずに処理する（#33）。
 */
export interface IdempotencyStore {
  begin(key: string, lockSeconds: number): Promise<IdempotencyBeginResult>;
  complete(key: string, response: StoredResponse, ttlSeconds: number): Promise<void>;
  release(key: string): Promise<void>;
}
