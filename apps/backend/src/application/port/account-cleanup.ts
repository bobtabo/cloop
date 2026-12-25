import type { AccountCleanupMessage } from '../../domain/account';

/** 退会したユーザーの後片付けのキュー（#30。実装は SQS。ジョブと同じキューを使う）。 */
export interface AccountCleanupQueue {
  sendAccountCleanup(message: AccountCleanupMessage): Promise<void>;
}

/** ユーザーに紐づくキャッシュのキーを消す（#23・#30。実装は Valkey）。 */
export interface UserKeyCleaner {
  deleteUserKeys(userId: number): Promise<number>;
}
