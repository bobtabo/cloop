import { ExternalServiceError } from '../../domain/error';

/** Valkey のコマンドを動かし、失敗を ExternalServiceError（503）にする。 */
export async function command<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw new ExternalServiceError('valkey', { cause: error });
  }
}

export const assertTtl = (ttlSeconds: number) => {
  if (!Number.isInteger(ttlSeconds) || ttlSeconds <= 0) {
    // 保持期間のないキーは作らない（#23）
    throw new Error(`保持期間は 1 秒以上の整数にしてください: ${ttlSeconds}`);
  }
};
